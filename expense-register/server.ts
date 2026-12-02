import express from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';

dotenv.config();

let cachedAiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

interface ExtractPageInput {
  pageNumber: number;
  imageDataUrl: string;
  textHints?: string;
}

interface ExistingCategoryInput {
  id: string;
  name: string;
  subcategories: { id: string; name: string }[];
}

function parseDataUrlParts(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
  const BILLING_API_URL = process.env.BILLING_API_URL || 'http://127.0.0.1:5000';
  const DATA_DIR = path.resolve(import.meta.dirname, '.data');
  const LOCAL_STATE_FILE = path.join(DATA_DIR, 'expense-tracker-state.json');

  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'healthy', port: PORT });
  });

  // Clean proxy to GNBilling PostgreSQL backend with local JSON fallback
  app.get('/api/expense-tracker/state', async (req, res) => {
    try {
      const bizHeader = (req.headers['x-business-id'] as string) || '';
      const upstream = await fetch(`${BILLING_API_URL}/api/expense-tracker/state`, {
        headers: bizHeader ? { 'x-business-id': bizHeader } : {},
      });
      if (upstream.ok) {
        const data = await upstream.json();
        return res.json(data);
      }
    } catch {
      // Fallback to local JSON store if main billing server is offline
    }
    try {
      const raw = await fs.readFile(LOCAL_STATE_FILE, 'utf-8');
      return res.json({ state: JSON.parse(raw), source: 'local_file' });
    } catch {
      return res.json({ state: null, source: 'none' });
    }
  });

  app.put('/api/expense-tracker/state', async (req, res) => {
    const payload = req.body;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return res.status(400).json({ error: 'Invalid expense tracker state payload' });
    }

    try {
      const bizHeader = (req.headers['x-business-id'] as string) || '';
      const upstream = await fetch(`${BILLING_API_URL}/api/expense-tracker/state`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(bizHeader ? { 'x-business-id': bizHeader } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (upstream.ok) {
        const data = await upstream.json();
        return res.json(data);
      }
    } catch {
      // Fallback to local JSON store if main billing server is offline
    }

    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const savedAt = new Date().toISOString();
      await fs.writeFile(LOCAL_STATE_FILE, JSON.stringify({ ...payload, savedAt }, null, 2), 'utf-8');
      return res.json({ ok: true, savedAt, storage: 'local_file' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save state';
      return res.status(500).json({ error: message });
    }
  });

  app.delete('/api/expense-tracker/state', async (req, res) => {
    try {
      const bizHeader = (req.headers['x-business-id'] as string) || '';
      const upstream = await fetch(`${BILLING_API_URL}/api/expense-tracker/state`, {
        method: 'DELETE',
        headers: bizHeader ? { 'x-business-id': bizHeader } : {},
      });
      if (upstream.ok) {
        const data = await upstream.json();
        return res.json(data);
      }
    } catch {
      // Fallback to local cleanup
    }
    await fs.unlink(LOCAL_STATE_FILE).catch(() => {});
    return res.json({ ok: true, clearedAt: new Date().toISOString() });
  });

  app.get('/api/expense-tracker/summary', async (req, res) => {
    try {
      const bizHeader = (req.headers['x-business-id'] as string) || '';
      const upstream = await fetch(`${BILLING_API_URL}/api/expense-tracker/summary`, {
        headers: bizHeader ? { 'x-business-id': bizHeader } : {},
      });
      if (upstream.ok) {
        return res.json(await upstream.json());
      }
    } catch {
      // Fallback
    }
    return res.json({ hasState: false, accountsCount: 0, transactionsCount: 0, loansCount: 0 });
  });

  app.post('/api/requirements/efficiency-report', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      }

      const { requirements } = req.body;
      const prompt = `You are an operations analyst for Grow Naturals (a plant nursery & ceramic planter business).
Analyze the following past 30 days of Customer Requirements data and generate a concise, actionable "Operations Efficiency" insight report (3-5 bullet points covering completion rate, sourcing bottlenecks, urgent/overdue risks, and top requested categories).

Data:
${JSON.stringify(requirements, null, 2)}`;

      const response = await getAiClient().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      res.json({ report: response.text || 'No insights generated.' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate report';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/requirements/smart-suggestions', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      }

      const { pendingItems, suppliers } = req.body;
      const prompt = `You are a procurement assistant for Grow Naturals.
Match the following newly added / pending customer product requests with the best potential suppliers from the Supplier Database based on specializations, city, and past history.
Return a concise, bulleted list of recommendations (Product -> Recommended Supplier + brief reason).

Pending Products:
${JSON.stringify(pendingItems, null, 2)}

Supplier Database:
${JSON.stringify(suppliers, null, 2)}`;

      const response = await getAiClient().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      res.json({ suggestions: response.text || 'No suggestions generated.' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate suggestions';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/gallery/extract-brochure', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      }

      const {
        pages = [],
        supplierName = '',
        brochureTitle = '',
        existingCategories = [],
      } = req.body as {
        pages: ExtractPageInput[];
        supplierName: string;
        brochureTitle: string;
        existingCategories: ExistingCategoryInput[];
      };

      if (!Array.isArray(pages) || pages.length === 0) {
        return res.status(400).json({ error: 'No brochure pages provided for extraction.' });
      }

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      for (const pg of pages) {
        parts.push({
          text: `--- PAGE ${pg.pageNumber} ---${
            pg.textHints ? `\nExtracted PDF text hints: ${pg.textHints}` : ''
          }`,
        });
        const imgParts = parseDataUrlParts(pg.imageDataUrl || '');
        if (imgParts) {
          parts.push({
            inlineData: {
              mimeType: imgParts.mimeType,
              data: imgParts.data,
            },
          });
        }
      }

      const categoryGuide = existingCategories
        .map(
          (c) =>
            `- ${c.name}: [${c.subcategories.map((s) => s.name).join(', ')}]`
        )
        .join('\n');

      parts.push({
        text: `You are a product catalog extraction specialist for Grow Naturals (a plant nursery, ceramic/FRP planters, and landscaping materials business).

Analyze the brochure pages above (Brochure: "${brochureTitle || 'Supplier Catalogue'}", Supplier: "${supplierName || 'Unknown'}").
Identify every individual product visible in the images or text on each page.

CRITICAL RULES:
1. NEVER guess missing or illegible rates, dimensions/sizes, product codes, or varieties. If a field is not clearly visible or legible, leave it empty ("") or null for rate, and explicitly add the field name (one of: "productName", "productCode", "size", "colors", "variety", "rate") to "uncertainFields" so an administrator verifies it manually!
2. Map each product to the closest existing Main Category & Subcategory from this list whenever possible. If none fit cleanly, suggest a clear new category/subcategory name and set "isNewCategorySuggested": true.
Existing Categories:
${categoryGuide}
3. Provide a normalized bounding box "cropBox" (0 to 100 percentage coordinates: x, y, width, height) tightly enclosing that product's photo on its pageNumber so the frontend can crop the individual product image automatically.
4. Extract all visible color options into "colors" (e.g., ["White", "Black", "Green"]).`,
      });

      const response = await getAiClient().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pageNumber: { type: Type.INTEGER },
                productName: { type: Type.STRING },
                productCode: { type: Type.STRING },
                suggestedMainCategory: { type: Type.STRING },
                suggestedSubcategory: { type: Type.STRING },
                isNewCategorySuggested: { type: Type.BOOLEAN },
                size: { type: Type.STRING },
                colors: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                variety: { type: Type.STRING },
                rate: { type: Type.NUMBER, nullable: true },
                currency: { type: Type.STRING },
                description: { type: Type.STRING },
                cropBox: {
                  type: Type.OBJECT,
                  properties: {
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    width: { type: Type.NUMBER },
                    height: { type: Type.NUMBER },
                  },
                },
                uncertainFields: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                confidenceNote: { type: Type.STRING },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      let extractedProducts: unknown[] = [];
      try {
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed)) {
          extractedProducts = parsed;
        }
      } catch {
        extractedProducts = [];
      }

      res.json({
        extractedProducts,
        modelUsed: 'gemini-4-hydrogen',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to extract products from brochure';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/brochures/ai-extract', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      }

      const {
        pages = [],
        supplierName = '',
        brochureTitle = '',
        existingCategories = [],
      } = req.body as {
        pages: ExtractPageInput[];
        supplierName: string;
        brochureTitle: string;
        existingCategories: string[];
      };

      if (!Array.isArray(pages) || pages.length === 0) {
        return res.status(400).json({ error: 'No PDF or brochure pages provided for AI Extract.' });
      }

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      for (const pg of pages) {
        parts.push({
          text: `--- BROCHURE PAGE ${pg.pageNumber} ---${
            pg.textHints ? `\nPDF extracted text hints: ${pg.textHints}` : ''
          }`,
        });
        const imgParts = parseDataUrlParts(pg.imageDataUrl || '');
        if (imgParts) {
          parts.push({
            inlineData: {
              mimeType: imgParts.mimeType,
              data: imgParts.data,
            },
          });
        }
      }

      const categoryListText =
        existingCategories.length > 0
          ? existingCategories.map((c) => `- ${c}`).join('\n')
          : '- Indoor Plants\n- Ceramic Pots\n- Outdoor Plants\n- Landscaping Materials';

      parts.push({
        text: `You are an AI catalogue parser for Grow Naturals' Brochure Management module (nursery plants, planters/pots, soil, stones, and landscaping supplies).

Parse the uploaded PDF brochure pages above (Title: "${brochureTitle || 'Supplier Brochure'}", Supplier: "${supplierName || 'Supplier'}").
Identify every distinct product shown in images, tables, or catalogue blocks on each page.

STRICT EXTRACTION RULES:
1. Extract accurate "productName", "sku" (item code / model code / supplier SKU), "dimensions" (exact size, height, width, diameter, e.g. "18 inch (H) x 14 inch (D)" or "12 inch"), "colorVariety" (colors, finish, or plant variety), "expectedPrice" (numeric listed rate if legible, otherwise null), and brief "notes" (material, pot specs, care/usage notes).
2. NEVER fabricate or guess illegible SKUs, dimensions, or rates. If a field is missing or unclear on the page, leave strings empty ("") or rate null, and add the field name ("productName", "sku", "dimensions", "colorVariety", "expectedPrice") to "uncertainFields" so staff can verify it manually.
3. Map each extracted item to one of the Existing Categories below via "suggestedCategory" and set "isNewCategory": false if it matches cleanly. If no existing category fits well, propose a clean, concise new category name (e.g. "FRP Planters", "Garden Lighting", "Pebbles & Gravel") in "suggestedCategory" and set "isNewCategory": true.
Existing Categories:
${categoryListText}
4. Provide normalized bounding coordinates "cropBox" (0 to 100 percentages: x, y, width, height) tightly wrapping the product image/card on that "pageNumber" so we can auto-crop the thumbnail and place a clickable hotspot on the brochure viewer.`,
      });

      const response = await getAiClient().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pageNumber: { type: Type.INTEGER },
                productName: { type: Type.STRING },
                sku: { type: Type.STRING },
                dimensions: { type: Type.STRING },
                colorVariety: { type: Type.STRING },
                expectedPrice: { type: Type.NUMBER, nullable: true },
                suggestedCategory: { type: Type.STRING },
                isNewCategory: { type: Type.BOOLEAN },
                notes: { type: Type.STRING },
                cropBox: {
                  type: Type.OBJECT,
                  properties: {
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    width: { type: Type.NUMBER },
                    height: { type: Type.NUMBER },
                  },
                },
                uncertainFields: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                confidenceNote: { type: Type.STRING },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      let extractedItems: unknown[] = [];
      try {
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed)) {
          extractedItems = parsed;
        }
      } catch {
        extractedItems = [];
      }

      res.json({
        extractedItems,
        modelUsed: 'gemini-4-hydrogen',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to run AI Extract on brochure PDF';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/invoices/extract', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      }

      const {
        pages = [],
        excelRowsText = '',
        fileName = '',
        fileType = 'pdf',
        existingCategories = [],
      } = req.body as {
        pages?: ExtractPageInput[];
        excelRowsText?: string;
        fileName?: string;
        fileType?: 'pdf' | 'image' | 'excel';
        existingCategories?: ExistingCategoryInput[];
      };

      const hasPages = Array.isArray(pages) && pages.length > 0;
      const hasExcel = typeof excelRowsText === 'string' && excelRowsText.trim().length > 0;

      if (!hasPages && !hasExcel) {
        return res.status(400).json({
          error: 'Please upload a PDF, image, or Excel/CSV invoice file for extraction.',
        });
      }

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];
      let hasReadableContent = false;

      if (hasPages) {
        for (const pg of pages) {
          const textHint = typeof pg.textHints === 'string' ? pg.textHints.trim() : '';
          const imgParts = parseDataUrlParts(pg.imageDataUrl || '');
          if (textHint || imgParts) {
            hasReadableContent = true;
          }
          parts.push({
            text: `--- INVOICE PAGE ${pg.pageNumber} ---${
              textHint ? `\nPDF text hints: ${textHint}` : ''
            }`,
          });
          if (imgParts) {
            parts.push({
              inlineData: {
                mimeType: imgParts.mimeType,
                data: imgParts.data,
              },
            });
          }
        }
      }

      if (hasExcel) {
        hasReadableContent = true;
        parts.push({
          text: `--- SPREADSHEET / EXCEL INVOICE DATA (${fileName || 'invoice.xlsx'}) ---\n${excelRowsText}`,
        });
      }

      if (!hasReadableContent) {
        return res.status(400).json({
          error:
            'No readable invoice page image or spreadsheet text was found in the uploaded file.',
        });
      }

      const categoryGuide = existingCategories
        .map(
          (c) => `- ${c.name}: [${c.subcategories.map((s) => s.name).join(', ')}]`
        )
        .join('\n');

      parts.push({
        text: `You are an expert purchase accounting & inventory extraction engine for Grow Naturals (a plant nursery, ceramic/FRP planters, and landscaping materials business).

Extract accurate supplier details, invoice metadata, freight/other categorized charges, line items, and ALL dynamic extra columns/fields from the uploaded ${fileType.toUpperCase()} supplier purchase invoice ("${fileName || 'Supplier Invoice'}").

STRICT ACCURACY & DYNAMIC EXTRACTION RULES:
1. Header fields: "supplierName", "supplierGstin", "supplierCity", "supplierPhone", "invoiceNumber", "invoiceDate" (YYYY-MM-DD format if legible), "transportExpense" (numeric freight/delivery charge, 0 if none), "loadingOtherExpense" (packing/loading/crating charge if not itemized below, 0 if none), "expensePercent" (numeric % if freight/expenses are shown as %, else 0), and "notes".
2. Categorized extra charges ("otherCharges"): Extract any non-product bill charges such as Unloading & Labour, Packaging & Crating, Local Cartage / Auto, Freight Insurance, Customs / Duty, Handling / Brokerage, Toll & Weighbridge as [{ category, amount }]. Do NOT duplicate transportExpense inside otherCharges.
3. Invoice-level dynamic metadata ("dynamicFields"): Extract any extra header metadata present on the invoice (e.g. PO Number, E-Way Bill No, Delivery Challan, Vehicle No, LR No, Payment Terms, Due Date, State/Place of Supply) as [{ label, value }].
4. For each line item extract:
   - "productName" (clean item name)
   - "productCode" (SKU / item code / catalog code if shown, else "")
   - "size" (dimensions/pot size/weight/volume, e.g. "12 inch", "Medium", "25 kg", else "")
   - "color" (color/finish if shown, else "")
   - "variety" (plant cultivar, glaze, or material type, else "")
   - "unit" (e.g. "pcs", "pots", "bags", "nos")
   - "hsnCode" (HSN/SAC code if shown, else "")
   - "description" (any extra specification, botanical name, material, or line remarks printed under/beside the item)
   - "quantity" (exact numeric billed quantity)
   - "unitPrice" (exact numeric unit rate printed on bill before discount)
   - "rateIsTaxInclusive" (boolean: true ONLY if the printed unit rate already includes GST; false if pre-tax/base rate)
   - "printedTaxableAmount" (exact numeric taxable value printed for the row if shown, else 0)
   - "printedLineTotal" (exact numeric row total printed on bill if shown, else 0)
   - "discountPercent" (numeric % discount on line, 0 if none; convert flat discount into equivalent % if only discount amount is shown)
   - "gstPercent" (total GST % such as 0, 5, 12, 18, 28; sum CGST+SGST if split)
   - "dynamicFields": Extract EVERY extra column or attribute on that row (such as MRP, Brand, Material, Pack Qty, Gross/Net Weight, Botanical Name, Grade, Warranty, Origin, CGST Amt, SGST Amt) as [{ label, value }]!
   - "suggestedMainCategory" and "suggestedSubcategory" mapped to Existing Categories below whenever possible
   - "uncertainFields": list any field names ("productName", "productCode", "size", "quantity", "unitPrice", "gstPercent") that were missing, blurry, or ambiguous! NEVER guess illegible prices or quantities—use 0 and flag in "uncertainFields".
   - "confidenceNote": short verification note (e.g., if rate was converted or split tax was summed).

Verify arithmetic consistency across quantity, unitPrice, discountPercent, printedTaxableAmount, gstPercent, and printedLineTotal before returning JSON.

Existing Categories:
${categoryGuide || '- Indoor Plants\n- Pots & Planters\n- Outdoor Plants\n- Stones & Pebbles'}`,
      });

      const response = await getAiClient().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              supplierName: { type: Type.STRING },
              supplierGstin: { type: Type.STRING },
              supplierCity: { type: Type.STRING },
              supplierPhone: { type: Type.STRING },
              invoiceNumber: { type: Type.STRING },
              invoiceDate: { type: Type.STRING },
              transportExpense: { type: Type.NUMBER },
              loadingOtherExpense: { type: Type.NUMBER },
              expensePercent: { type: Type.NUMBER },
              notes: { type: Type.STRING },
              otherCharges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    amount: { type: Type.NUMBER },
                  },
                },
              },
              dynamicFields: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    value: { type: Type.STRING },
                  },
                },
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    productName: { type: Type.STRING },
                    productCode: { type: Type.STRING },
                    size: { type: Type.STRING },
                    color: { type: Type.STRING },
                    variety: { type: Type.STRING },
                    unit: { type: Type.STRING },
                    hsnCode: { type: Type.STRING },
                    description: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    unitPrice: { type: Type.NUMBER },
                    rateIsTaxInclusive: { type: Type.BOOLEAN },
                    printedTaxableAmount: { type: Type.NUMBER },
                    printedLineTotal: { type: Type.NUMBER },
                    discountPercent: { type: Type.NUMBER },
                    gstPercent: { type: Type.NUMBER },
                    dynamicFields: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          label: { type: Type.STRING },
                          value: { type: Type.STRING },
                        },
                      },
                    },
                    suggestedMainCategory: { type: Type.STRING },
                    suggestedSubcategory: { type: Type.STRING },
                    uncertainFields: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    confidenceNote: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      if (!rawText) {
        return res.status(422).json({
          error:
            'AI returned an empty response for this invoice. Please check image clarity or try another file.',
        });
      }

      let parsed: Record<string, unknown> | null = null;
      try {
        const candidate = JSON.parse(rawText);
        if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
          parsed = candidate as Record<string, unknown>;
        }
      } catch {
        parsed = null;
      }

      if (!parsed) {
        return res.status(422).json({
          error:
            'Could not parse structured invoice data from the uploaded document. Please try a clearer PDF, image, or Excel/CSV file.',
        });
      }

      res.json({
        extractedInvoice: parsed,
        modelUsed: 'gemini-4-hydrogen',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to extract items from purchase invoice';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/gallery/identify-photo', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      }

      const {
        imageDataUrl = '',
        fileName = '',
        existingProducts = [],
      } = req.body as {
        imageDataUrl: string;
        fileName: string;
        existingProducts: Array<{
          id: string;
          name: string;
          sku: string;
          size: string;
          variety: string;
          availableColors: string[];
          imageCount: number;
        }>;
      };

      const imgParts = parseDataUrlParts(imageDataUrl);
      if (!imgParts) {
        return res.status(400).json({ error: 'Valid imageDataUrl is required.' });
      }

      const catalogText = existingProducts
        .map(
          (p) =>
            `- ID: ${p.id} | Name: ${p.name} | Code: ${p.sku} | Size: ${p.size || 'N/A'} | Variety: ${p.variety || 'N/A'} | Colors: ${p.availableColors.join(', ') || 'N/A'} | Existing Photos: ${p.imageCount}`
        )
        .join('\n');

      const response = await getAiClient().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: imgParts.mimeType,
                data: imgParts.data,
              },
            },
            {
              text: `You are a nursery & planter catalog matching assistant for Grow Naturals.
Inspect this uploaded photo (file name: "${fileName}") and read any visible label, product code, plant species, pot material/size, or color.
Match it against the Existing Products list below (prioritizing products that match by code, name, size, variety, and especially those with 0 existing photos if ambiguous).

Existing Products:
${catalogText}`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchedProductId: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
              detectedLabelOrName: { type: Type.STRING },
              detectedColor: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      let match: Record<string, unknown> = {};
      try {
        match = JSON.parse(rawText);
      } catch {
        match = {};
      }

      res.json({ match, modelUsed: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to identify product photo';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/expenses/auto-categorize', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      }

      const {
        description = '',
        paidTo = '',
        amount = 0,
        availableCategories = [],
        availableProjects = [],
        availableMaterialCategories = [],
      } = req.body as {
        description?: string;
        paidTo?: string;
        amount?: number;
        availableCategories?: Array<{ name: string; subcategories: string[] }>;
        availableProjects?: Array<{ name: string; type: string; location?: string }>;
        availableMaterialCategories?: string[];
      };

      const cleanDesc = `${description}`.trim();
      const cleanPayee = `${paidTo}`.trim();

      if (!cleanDesc && !cleanPayee) {
        return res.status(400).json({
          error: 'Transaction description or payee name is required for AI categorization.',
        });
      }

      const categoriesGuide =
        availableCategories.length > 0
          ? availableCategories
              .map((c) => `- ${c.name}: [${c.subcategories.join(', ')}]`)
              .join('\n')
          : '- Operations: [Daily Wages, Material Costs, Petty Cash, Site Tools, Logistics]\n- Household: [Groceries, Food & Dining, Electricity, Home Maintenance]\n- Vehicle: [Fuel, Vehicle Service, Parking & Toll]\n- Personal: [Shopping, Medical & Pharmacy, Travel & Commute]\n- Property: [House Rent, Society Maintenance, Home Renovation]';

      const projectsGuide =
        availableProjects.length > 0
          ? availableProjects
              .map(
                (p) =>
                  `- "${p.name}" (${p.type}${p.location ? `, ${p.location}` : ''})`
              )
              .join('\n')
          : '- None';

      const materialsGuide =
        availableMaterialCategories.length > 0
          ? availableMaterialCategories.join(', ')
          : 'Fertilizer & Soil, Irrigation Parts, Sapling Bags & Trays, Plant Nutrition, Hardware & Tools, Pots & Planters, Plants & Saplings, Stones & Landscaping, Fuel & Logistics';

      const response = await getAiClient().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `You are an intelligent expense & operations categorizer for Grow Naturals (a plant nursery, ceramic/FRP planter retail shop, warehouse, and landscaping project business, plus personal/household finance).

Analyze the transaction below and classify it accurately:
- Description / Memo: "${cleanDesc || 'N/A'}"
- Payee / Vendor / Merchant: "${cleanPayee || 'N/A'}"
- Amount: ₹${Number(amount) || 0}

Available Expense Categories & Subcategories (choose strictly from these):
${categoriesGuide}

Available Grow Naturals Projects / Work Sites:
${projectsGuide}

Available Material Categories:
${materialsGuide}

RULES:
1. "category" MUST match one of the Available Expense Categories exactly. "subcategory" MUST match one of that category's subcategories.
2. Set "expenseNature" to "business" if the transaction relates to nursery stock, plants, pots, landscaping sites, labour/wages, hardware, irrigation, soil, fuel for commercial transport/tractor, or supplier purchases; otherwise "personal".
3. "suggestedProject": If the description/payee mentions or clearly maps to one of the Available Grow Naturals Projects / Work Sites (e.g. partial site names like "Green Valley", "Palm Grove", "Hiranandani", "MG Road", "Warehouse", "Polyhouse", "Bypass", "Orchid"), return that exact project name; otherwise return "".
4. "suggestedMaterialCategory": If the transaction involves purchasing or using physical nursery/landscaping/maintenance materials, consumables, pots, plants, tools, irrigation, or diesel/transport supplies, return the closest exact option from Available Material Categories; otherwise return "".
5. "suggestedTags": 1 to 3 concise #tags (e.g. ["#Irrigation", "#GreenValley"]).
6. "confidence": integer 0-100 reflecting match clarity.
7. "reason": one short sentence explaining the classification.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              subcategory: { type: Type.STRING },
              expenseNature: { type: Type.STRING },
              suggestedProject: { type: Type.STRING },
              suggestedMaterialCategory: { type: Type.STRING },
              suggestedTags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              confidence: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      let suggestion: Record<string, unknown> = {};
      try {
        suggestion = JSON.parse(rawText);
      } catch {
        suggestion = {};
      }

      res.json({ suggestion, modelUsed: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to auto-categorize expense';
      res.status(500).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);
  let viteInstance: Awaited<ReturnType<typeof createViteServer>> | null = null;

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        watch: hmrDisabled
          ? null
          : { ignored: ['**/.aistudio/**', '**/dist/**', '**/node_modules/**'] },
      },
      appType: 'spa',
    }).then((vite) => {
      viteInstance = vite;
      return vite;
    });

    // Prevent unhandled rejection before any request arrives
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite middleware:', err);
    });

    app.use(async (req, res, next) => {
      try {
        const vite = viteInstance || (await vitePromise);
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    app.use(express.static(path.resolve(import.meta.dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(import.meta.dirname, 'dist', 'index.html'));
    });
  }

  httpServer.on('error', (err) => {
    console.error('Server listen error:', err);
    process.exit(1);
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  let isShuttingDown = false;
  const shutdown = async () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    httpServer.close();
    httpServer.closeAllConnections?.();
    if (viteInstance) {
      await viteInstance.close().catch(() => {});
    }
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
