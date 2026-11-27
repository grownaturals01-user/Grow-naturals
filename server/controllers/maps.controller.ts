import { Request, Response } from 'express';

export class MapsController {
  static async geocode(req: Request, res: Response): Promise<void> {
    try {
      const mapsKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
      if (!mapsKey) {
        res.status(503).json({ error: 'Google Maps API key is not configured on the server.' });
        return;
      }

      const { address, lat, lng } = req.body || {};
      const params = new URLSearchParams({ key: mapsKey });

      if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
        params.set('latlng', `${lat},${lng}`);
      } else if (typeof address === 'string' && address.trim().length > 0) {
        params.set('address', address.trim());
      } else {
        res.status(400).json({ error: 'Provide either a valid address string or numeric lat/lng coordinates.' });
        return;
      }

      const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`);
      const data: any = await response.json().catch(() => null);

      if (
        response.status === 429 ||
        data?.status === 'OVER_QUERY_LIMIT' ||
        data?.status === 'RESOURCE_EXHAUSTED' ||
        (typeof data?.error_message === 'string' && data.error_message.toLowerCase().includes('quota'))
      ) {
        res.status(429).json({
          status: 'OVER_QUERY_LIMIT',
          error: data?.error_message || 'Google Maps Geocoding quota exceeded.',
        });
        return;
      }

      if (!response.ok || !data) {
        res.status(response.status || 502).json({
          status: data?.status || 'ERROR',
          error: data?.error_message || 'Failed to reach Google Maps Geocoding service.',
        });
        return;
      }

      if (data.status === 'ZERO_RESULTS' || !Array.isArray(data.results)) {
        res.json({ status: 'ZERO_RESULTS', results: [] });
        return;
      }

      if (data.status !== 'OK') {
        res.status(400).json({
          status: data.status,
          error: data.error_message || `Geocoding failed with status ${data.status}`,
        });
        return;
      }

      const mappedResults = data.results
        .slice(0, 5)
        .map((item: any) => ({
          formattedAddress: item.formatted_address || '',
          placeId: item.place_id || '',
          lat: item.geometry?.location?.lat,
          lng: item.geometry?.location?.lng,
        }))
        .filter(
          (item: any) =>
            typeof item.lat === 'number' &&
            typeof item.lng === 'number' &&
            Number.isFinite(item.lat) &&
            Number.isFinite(item.lng)
        );

      res.json({ status: 'OK', results: mappedResults });
    } catch (error: any) {
      console.error('[MapsController] Geocode proxy error:', error);
      res.status(500).json({ error: error.message || 'Geocoding request failed' });
    }
  }
}
