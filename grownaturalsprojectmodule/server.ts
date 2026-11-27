import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '25mb' }));

// Initialize GoogleGenAI client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
} else {
  console.warn('⚠️ GEMINI_API_KEY not found in environment. Fallback estimator will be active.');
}

/**
 * Intelligent algorithmic fallback estimator for landscaping quotes.
 * Ensures the app never breaks if offline, rate limited, or without API key.
 */
function generateAlgorithmicQuote(input: any) {
  const plotArea = Number(input.plotAreaSqFt) || 2400;
  const lawnArea = Number(input.lawnAreaSqFt) || Math.round(plotArea * 0.5);
  const hardscapeArea = Number(input.hardscapeAreaSqFt) || Math.round(plotArea * 0.2);
  const plantingArea = Number(input.plantingBedAreaSqFt) || Math.round(plotArea * 0.2);
  const style = input.landscapingStyle || 'Modern Minimalist Villa Garden';
  const tier = input.qualityTier || 'Premium Residential';

  const tierMultiplier = tier === 'Luxury Architectural' ? 1.45 : tier === 'Economy / Standard' ? 0.75 : 1.0;

  const grassRate = Math.round(35 * tierMultiplier);
  const soilRate = Math.round(55 * tierMultiplier);
  const stoneRate = Math.round(140 * tierMultiplier);
  const shrubRate = Math.round(180 * tierMultiplier);
  const treeRate = Math.round(3800 * tierMultiplier);

  const suggestedItems: any[] = [];

  // 1. Lawn & Turf
  if (lawnArea > 0) {
    suggestedItems.push({
      id: `ai-item-${Date.now()}-1`,
      category: 'plants',
      name: tier === 'Luxury Architectural' ? 'Tifdwarf Hybrid Superfine Turf Grass' : 'Selection 1 Bermuda Grass Carpet Turf (Cynodon dactylon)',
      spec: 'Harvested nursery sod rolls, uniform root-mat, weed-free',
      quantity: lawnArea,
      unit: 'sq.ft',
      unitPrice: grassRate,
      total: lawnArea * grassRate,
      rationale: `Optimal ground cover for ${style}; provides drought resilience and high foot-traffic endurance.`,
    });

    suggestedItems.push({
      id: `ai-item-${Date.now()}-2`,
      category: 'materials',
      name: 'Screened Red Loam Planting Soil & Organic Vermicompost',
      spec: '10mm sieved fertile topsoil enriched with cow dung manure (70:30 ratio)',
      quantity: Math.max(2, Math.round(lawnArea / 400)),
      unit: 'truckloads (3 ton)',
      unitPrice: Math.round(4200 * tierMultiplier),
      total: Math.max(2, Math.round(lawnArea / 400)) * Math.round(4200 * tierMultiplier),
      rationale: 'Required 3-inch nutrient-rich root sub-base before turf laying.',
    });
  }

  // 2. Hardscaping & Pavers
  if (hardscapeArea > 0) {
    suggestedItems.push({
      id: `ai-item-${Date.now()}-3`,
      category: 'materials',
      name: style.includes('Zen') ? 'Flamed Grey Granite Stepping Slabs & River Cobbles' : 'Natural Kadappa Black Flagstone Steppers (2x1 ft)',
      spec: 'Hand-cut 30mm calibrated natural stone with sawn edges',
      quantity: hardscapeArea,
      unit: 'sq.ft',
      unitPrice: stoneRate,
      total: hardscapeArea * stoneRate,
      rationale: `Weather-resistant walkway paving harmonizing with the ${style} aesthetic.`,
    });
  }

  // 3. Plants & Focal Trees
  if (plantingArea > 0) {
    const focalTreesCount = Math.max(2, Math.round(plotArea / 1200));
    suggestedItems.push({
      id: `ai-item-${Date.now()}-4`,
      category: 'plants',
      name: style.includes('Tropical') ? 'Foxtail Palm (Wodyetia bifurcata) & Red Frangipani' : 'Plumeria alba (Champa) & Cycas revoluta Specimen',
      spec: 'Containerized mature plants, 6-8 ft height, well-branched canopy',
      quantity: focalTreesCount,
      unit: 'nos',
      unitPrice: treeRate,
      total: focalTreesCount * treeRate,
      rationale: 'Architectural focal points anchoring garden corners and sightlines.',
    });

    const shrubCount = Math.max(15, Math.round(plantingArea / 15));
    suggestedItems.push({
      id: `ai-item-${Date.now()}-5`,
      category: 'plants',
      name: 'Layered Shrub Borders (Schefflera, Golden Duranta, Philodendron)',
      spec: 'Healthy 8-inch nursery bag plants with established root systems',
      quantity: shrubCount,
      unit: 'nos',
      unitPrice: shrubRate,
      total: shrubCount * shrubRate,
      rationale: 'Multi-tiered density planting for privacy screening and lush perimeter foliage.',
    });
  }

  // 4. Irrigation Option
  if (input.includeIrrigation) {
    suggestedItems.push({
      id: `ai-item-${Date.now()}-6`,
      category: 'materials',
      name: 'Micro-Drip & Pop-Up Sprinkler Automation Network',
      spec: 'Rain Bird / Netafim pressure-compensating emitters, 16mm lateral pipes, and digital timer',
      quantity: 1,
      unit: 'set',
      unitPrice: Math.round(plotArea * 18 * tierMultiplier),
      total: Math.round(plotArea * 18 * tierMultiplier),
      rationale: 'Cuts water consumption by 40% while preventing over-watering of turf.',
    });
  }

  // 5. Lighting Option
  if (input.includeLighting) {
    suggestedItems.push({
      id: `ai-item-${Date.now()}-7`,
      category: 'materials',
      name: 'Low-Voltage Warm LED Pathway Bollards & Tree Spotlights',
      spec: 'IP67 waterproof brass-finish fixtures with waterproof underground cabling',
      quantity: Math.max(6, Math.round(plotArea / 350)),
      unit: 'fixtures',
      unitPrice: Math.round(1800 * tierMultiplier),
      total: Math.max(6, Math.round(plotArea / 350)) * Math.round(1800 * tierMultiplier),
      rationale: 'Enhances evening ambiance and illuminates key specimen trees.',
    });
  }

  // 6. Water Feature Option
  if (input.includeWaterFeature) {
    suggestedItems.push({
      id: `ai-item-${Date.now()}-8`,
      category: 'materials',
      name: 'Natural Stone Cascading Water Feature & Submersible Pump',
      spec: 'Granite spillway with filtration chamber, quiet 45W pump, and LED underwater ring',
      quantity: 1,
      unit: 'complete set',
      unitPrice: Math.round(48000 * tierMultiplier),
      total: Math.round(48000 * tierMultiplier),
      rationale: 'Soothing acoustic soundscape and focal garden centerpiece.',
    });
  }

  // 7. Pergola Option
  if (input.includePergola) {
    suggestedItems.push({
      id: `ai-item-${Date.now()}-9`,
      category: 'materials',
      name: 'Structural Wood-Plastic Composite (WPC) Garden Pergola',
      spec: '10x10 ft modular pergola with anti-rot posts and overhead shade rafters',
      quantity: 1,
      unit: 'structure',
      unitPrice: Math.round(75000 * tierMultiplier),
      total: Math.round(75000 * tierMultiplier),
      rationale: 'Outdoor shaded seating lounge integrated into lawn perimeter.',
    });
  }

  // 8. Site Labor
  const estimatedDays = Math.max(12, Math.round(plotArea / 120));
  const dailyLaborRate = Math.round(2800 * tierMultiplier);
  suggestedItems.push({
    id: `ai-item-${Date.now()}-10`,
    category: 'labour',
    name: 'Skilled Landscaping Crew, Earthmovers & Grading Mistris',
    spec: 'Debris clearing, soil grading with laser levels, turf planting, and post-installation rolling',
    quantity: estimatedDays,
    unit: 'days',
    unitPrice: dailyLaborRate,
    total: estimatedDays * dailyLaborRate,
    rationale: 'Complete execution crew including 1 head supervisor, 2 skilled gardeners, and 4 helpers.',
  });

  // 9. Transport
  suggestedItems.push({
    id: `ai-item-${Date.now()}-11`,
    category: 'transport',
    name: 'Nursery Freight & Soil Transport Trips',
    spec: 'Dedicated flatbed vehicle trips from wholesale nursery to site with careful offloading',
    quantity: Math.max(2, Math.round(plotArea / 800)),
    unit: 'trips',
    unitPrice: 4500,
    total: Math.max(2, Math.round(plotArea / 800)) * 4500,
    rationale: 'Direct transit to ensure live sods and flora arrive in prime moisture condition.',
  });

  let materialCostSubtotal = 0;
  let laborCostSubtotal = 0;
  let transportAllowance = 0;

  suggestedItems.forEach(item => {
    if (item.category === 'labour') {
      laborCostSubtotal += item.total;
    } else if (item.category === 'transport') {
      transportAllowance += item.total;
    } else {
      materialCostSubtotal += item.total;
    }
  });

  const estimatedGrandTotal = materialCostSubtotal + laborCostSubtotal + transportAllowance;

  return {
    summary: `Comprehensive preliminary costing for a ${plotArea.toLocaleString()} sq.ft ${style} (${tier} specification). Features ${lawnArea.toLocaleString()} sq.ft of lush lawn, ${hardscapeArea.toLocaleString()} sq.ft natural stone steppers, and curated layered flora.`,
    suggestedItems,
    materialCostSubtotal,
    laborCostSubtotal,
    transportAllowance,
    estimatedGrandTotal,
    suggestedTimelineDays: estimatedDays + 4,
    recommendedMarginPercent: tier === 'Luxury Architectural' ? 30 : 25,
    climateSuitability: 'Excellent for South Asian & warm subtropical urban microclimates with proper drainage.',
    keyDesignTips: [
      'Maintain a minimum 1.5% ground slope away from the main building foundation towards perimeter soakaway pits.',
      'Soak fresh sods within 45 minutes of delivery to establish deep root anchoring in red loam subsoil.',
      'Group plants with similar water demands together into hydro-zones to maximize irrigation efficiency.',
    ],
  };
}

const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:5000';

// Unified Backend Proxy: Forward all /api requests to PostgreSQL-backed Main Backend (Port 5000)
app.use('/api', async (req, res, next) => {
  try {
    const targetUrl = `${BACKEND_URL}/api${req.url}`;
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (k !== 'host' && typeof v === 'string') {
        headers[k] = v;
      }
    }
    headers['content-type'] = req.headers['content-type'] || 'application/json';

    const options: RequestInit = {
      method: req.method,
      headers,
    };
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
      options.body = JSON.stringify(req.body);
    }

    const response = await fetch(targetUrl, options);
    const contentType = response.headers.get('content-type') || 'application/json';
    res.status(response.status);
    res.setHeader('content-type', contentType);
    const body = await response.text();
    return res.send(body);
  } catch (err: any) {
    // If main backend is temporarily unreachable, fall through to local fallback handlers
    return next();
  }
});

// AI Quick Quote endpoint (Fallback if port 5000 is not reachable)
app.post('/api/ai/quick-quote', async (req, res) => {
  try {
    const input = req.body;

    if (!input || !input.plotAreaSqFt) {
      return res.status(400).json({ error: 'plotAreaSqFt is required' });
    }

    if (input.useOfflineEstimator === true) {
      const fallbackResult = generateAlgorithmicQuote(input);
      return res.json({ ...fallbackResult, estimationSource: 'formula' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or use the offline formula estimator.',
        canUseOfflineEstimator: true,
      });
    }

    const prompt = `You are a certified Senior Landscape Architect and Construction Estimator.
Analyze the following landscaping project dimensions and specifications to generate an accurate, realistic Bill of Quantities (BoQ) with material and labor costs.

PROJECT SPECIFICATIONS:
- Total Plot Area: ${input.plotAreaSqFt} sq.ft
- Lawn / Turf Area: ${input.lawnAreaSqFt || 'auto'} sq.ft
- Hardscaping / Paved Area: ${input.hardscapeAreaSqFt || 'auto'} sq.ft
- Planting Bed / Flora Area: ${input.plantingBedAreaSqFt || 'auto'} sq.ft
- Architectural Landscaping Style: ${input.landscapingStyle || 'Modern Minimalist Villa Garden'}
- Quality & Finish Tier: ${input.qualityTier || 'Premium Residential'}
- Add-ons: Irrigation: ${input.includeIrrigation ? 'Yes' : 'No'}, Lighting: ${input.includeLighting ? 'Yes' : 'No'}, Water Feature: ${input.includeWaterFeature ? 'Yes' : 'No'}, Pergola: ${input.includePergola ? 'Yes' : 'No'}
- Soil Condition: ${input.soilCondition || 'Red Loam'}
- City / Region: ${input.cityOrRegion || 'Bengaluru / Urban India'}
- Currency: ${input.currency || '₹'}

Please output a strictly valid JSON object matching this schema:
{
  "summary": "2-3 sentences overview of the landscape design concept and cost strategy",
  "materialCostSubtotal": number,
  "laborCostSubtotal": number,
  "transportAllowance": number,
  "estimatedGrandTotal": number,
  "suggestedTimelineDays": number,
  "recommendedMarginPercent": number,
  "climateSuitability": "string describing climate resilience",
  "keyDesignTips": ["tip 1", "tip 2", "tip 3"],
  "suggestedItems": [
    {
      "id": "item-1",
      "category": "materials" | "plants" | "pots" | "labour" | "transport",
      "name": "string (specific botanical or trade product name)",
      "spec": "string (thickness, species, dimensions, grade)",
      "quantity": number,
      "unit": "string (sq.ft, nos, truckloads, days, bags, sets)",
      "unitPrice": number,
      "total": number,
      "rationale": "short 1-line reason for this selection"
    }
  ]
}
Ensure prices reflect current market rates in the designated currency and region. Total of items should equal the grand total.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    if (response && response.text) {
      const parsed = JSON.parse(response.text);
      return res.json({ ...parsed, estimationSource: 'gemini' });
    }

    return res.status(502).json({
      error: 'Gemini returned an empty response. Please try again or use the offline formula estimator.',
      canUseOfflineEstimator: true,
    });
  } catch (error: any) {
    console.error('Error generating quick quote:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate AI quick quote',
      canUseOfflineEstimator: true,
    });
  }
});

// Persistent Call Logs Storage API (.data/call-logs.json)
const DATA_DIR = path.resolve(__dirname, '.data');
const CALL_LOGS_FILE = path.join(DATA_DIR, 'call-logs.json');

async function readStoredCallLogs(): Promise<any[] | null> {
  try {
    const raw = await fs.readFile(CALL_LOGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function writeStoredCallLogs(logs: any[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CALL_LOGS_FILE, JSON.stringify(logs, null, 2), 'utf-8');
}

app.get('/api/call-logs', async (_req, res) => {
  try {
    const logs = await readStoredCallLogs();
    res.json({ logs });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load call logs' });
  }
});

app.post('/api/call-logs', async (req, res) => {
  try {
    const incoming = req.body;
    if (!incoming || !incoming.contactName || !incoming.phone) {
      return res.status(400).json({ error: 'contactName and phone are required' });
    }
    const existing = (await readStoredCallLogs()) || [];
    const filtered = existing.filter((item: any) => item.id !== incoming.id);
    const updated = [incoming, ...filtered];
    await writeStoredCallLogs(updated);
    res.status(201).json({ log: incoming, total: updated.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to save call log' });
  }
});

app.put('/api/call-logs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body || {};
    const existing = (await readStoredCallLogs()) || [];
    const found = existing.some((item: any) => item.id === id);
    const updated = found
      ? existing.map((item: any) => (item.id === id ? { ...item, ...updates, id } : item))
      : [{ ...updates, id }, ...existing];
    await writeStoredCallLogs(updated);
    res.json({ ok: true, id });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update call log' });
  }
});

app.delete('/api/call-logs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = (await readStoredCallLogs()) || [];
    const updated = existing.filter((item: any) => item.id !== id);
    await writeStoredCallLogs(updated);
    res.json({ ok: true, id });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete call log' });
  }
});

// Persistent Workspace State Storage API (.data/workspace-state.json)
const WORKSPACE_STATE_FILE = path.join(DATA_DIR, 'workspace-state.json');

app.get('/api/workspace-state', async (_req, res) => {
  try {
    const raw = await fs.readFile(WORKSPACE_STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return res.json({ state: parsed });
  } catch {
    return res.json({ state: null });
  }
});

app.put('/api/workspace-state', async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Invalid workspace state payload' });
    }
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      WORKSPACE_STATE_FILE,
      JSON.stringify({ ...payload, savedAt: new Date().toISOString() }),
      'utf-8'
    );
    return res.json({ ok: true, savedAt: new Date().toISOString() });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to persist workspace state' });
  }
});

// Server-side Google Maps Geocoding / Reverse-Geocoding proxy (avoids browser CORS issues)
app.post('/api/maps/geocode', async (req, res) => {
  try {
    const mapsKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (!mapsKey) {
      return res.status(503).json({ error: 'Google Maps API key is not configured on the server.' });
    }

    const { address, lat, lng } = req.body || {};
    const params = new URLSearchParams({ key: mapsKey });

    if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
      params.set('latlng', `${lat},${lng}`);
    } else if (typeof address === 'string' && address.trim().length > 0) {
      params.set('address', address.trim());
    } else {
      return res.status(400).json({ error: 'Provide either a valid address string or numeric lat/lng coordinates.' });
    }

    const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`);
    const data: any = await response.json().catch(() => null);

    if (
      response.status === 429 ||
      data?.status === 'OVER_QUERY_LIMIT' ||
      data?.status === 'RESOURCE_EXHAUSTED' ||
      (typeof data?.error_message === 'string' && data.error_message.toLowerCase().includes('quota'))
    ) {
      return res.status(429).json({
        status: 'OVER_QUERY_LIMIT',
        error: data?.error_message || 'Google Maps Geocoding quota exceeded.',
      });
    }

    if (!response.ok || !data) {
      return res.status(response.status || 502).json({
        status: data?.status || 'ERROR',
        error: data?.error_message || 'Failed to reach Google Maps Geocoding service.',
      });
    }

    if (data.status === 'ZERO_RESULTS' || !Array.isArray(data.results)) {
      return res.json({ status: 'ZERO_RESULTS', results: [] });
    }

    if (data.status !== 'OK') {
      return res.status(400).json({
        status: data.status,
        error: data.error_message || `Geocoding failed with status ${data.status}`,
      });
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

    return res.json({ status: 'OK', results: mappedResults });
  } catch (error: any) {
    console.error('Geocode proxy error:', error);
    return res.status(500).json({ error: error.message || 'Geocoding request failed' });
  }
});

// Setup Vite or static serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`🌿 TerraFlow Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
