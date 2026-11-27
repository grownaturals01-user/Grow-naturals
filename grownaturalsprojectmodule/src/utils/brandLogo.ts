export const BRAND_LOGO_PATH = '/assets/aistudio/logo_8e29c4de.jpg';
export const BRAND_LOGO_ALT = 'Grow Naturals';

let cachedLogoDataUrl: string | null = null;
let logoLoadPromise: Promise<string | null> | null = null;

/**
 * Loads and caches the brand logo as a JPEG Data URL for client-side PDF generation.
 */
export async function loadBrandLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
  if (logoLoadPromise) return logoLoadPromise;

  logoLoadPromise = (async () => {
    try {
      const response = await fetch(BRAND_LOGO_PATH);
      if (!response.ok) return null;
      const blob = await response.blob();
      const dataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
      if (dataUrl) {
        cachedLogoDataUrl = dataUrl;
      }
      return dataUrl;
    } catch {
      return null;
    }
  })();

  return logoLoadPromise;
}
