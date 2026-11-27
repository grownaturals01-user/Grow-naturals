import { Request, Response } from 'express';

export class AiController {
  /**
   * Algorithmic estimator for landscaping quotes.
   */
  static generateAlgorithmicQuote(input: any) {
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

    suggestedItems.forEach((item) => {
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

  static async generateQuickQuote(req: Request, res: Response): Promise<void> {
    try {
      const input = req.body;

      if (!input || !input.plotAreaSqFt) {
        res.status(400).json({ error: 'plotAreaSqFt is required' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && input.useOfflineEstimator !== true) {
        try {
          const { GoogleGenAI } = await import('@google/genai');
          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          });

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
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });

          if (response && response.text) {
            const parsed = JSON.parse(response.text);
            res.json({ ...parsed, estimationSource: 'gemini' });
            return;
          }
        } catch (geminiError) {
          console.warn('[AiController] Gemini call failed, falling back to algorithmic estimator:', geminiError);
        }
      }

      // Algorithmic Fallback
      const fallbackResult = AiController.generateAlgorithmicQuote(input);
      res.json({ ...fallbackResult, estimationSource: 'formula' });
    } catch (error: any) {
      console.error('[AiController] Error generating quick quote:', error);
      res.status(500).json({ error: error.message || 'Failed to generate quick quote' });
    }
  }
}
