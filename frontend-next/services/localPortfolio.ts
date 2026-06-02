"use client";

import type { Holding, PortfolioAnalysisResult, ManualHoldingInput } from "@/types/portfolio";

export interface StockInfo {
  symbol: string;
  name: string;
  sector: string;
  currentPrice: number;
}

export const STOCK_DB: StockInfo[] = [
  { symbol: "RELIANCE", name: "Reliance Industries Ltd", sector: "Energy", currentPrice: 2850 },
  { symbol: "TCS", name: "Tata Consultancy Services Ltd", sector: "IT", currentPrice: 3850 },
  { symbol: "HDFCBANK", name: "HDFC Bank Ltd", sector: "Finance", currentPrice: 1650 },
  { symbol: "INFY", name: "Infosys Ltd", sector: "IT", currentPrice: 1420 },
  { symbol: "ICICIBANK", name: "ICICI Bank Ltd", sector: "Finance", currentPrice: 1120 },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever Ltd", sector: "Consumer", currentPrice: 2450 },
  { symbol: "BHARTIARTL", name: "Bharti Airtel Ltd", sector: "Telecom", currentPrice: 1250 },
  { symbol: "ITC", name: "ITC Ltd", sector: "Consumer", currentPrice: 430 },
  { symbol: "SBIN", name: "State Bank of India", sector: "Finance", currentPrice: 780 },
  { symbol: "BAJFINANCE", name: "Bajaj Finance Ltd", sector: "Finance", currentPrice: 6850 },
  { symbol: "WIPRO", name: "Wipro Ltd", sector: "IT", currentPrice: 520 },
  { symbol: "TITAN", name: "Titan Company Ltd", sector: "Consumer", currentPrice: 3450 },
  { symbol: "MARUTI", name: "Maruti Suzuki India Ltd", sector: "Auto", currentPrice: 11250 },
  { symbol: "SUNPHARMA", name: "Sun Pharmaceutical Industries Ltd", sector: "Healthcare", currentPrice: 1480 },
  { symbol: "ADANIENT", name: "Adani Enterprises Ltd", sector: "Energy", currentPrice: 2950 },
  { symbol: "NTPC", name: "NTPC Ltd", sector: "Energy", currentPrice: 340 },
  { symbol: "POWERGRID", name: "Power Grid Corporation of India Ltd", sector: "Energy", currentPrice: 280 },
  { symbol: "M&M", name: "Mahindra & Mahindra Ltd", sector: "Auto", currentPrice: 1680 },
  { symbol: "TATAMOTORS", name: "Tata Motors Ltd", sector: "Auto", currentPrice: 950 },
  { symbol: "TATASTEEL", name: "Tata Steel Ltd", sector: "Materials", currentPrice: 155 },
  { symbol: "JSWSTEEL", name: "JSW Steel Ltd", sector: "Materials", currentPrice: 810 },
  { symbol: "AXISBANK", name: "Axis Bank Ltd", sector: "Finance", currentPrice: 1080 },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank Ltd", sector: "Finance", currentPrice: 1820 },
  { symbol: "INDUSINDBK", name: "IndusInd Bank Ltd", sector: "Finance", currentPrice: 1420 },
  { symbol: "HCLTECH", name: "HCL Technologies Ltd", sector: "IT", currentPrice: 1420 },
  { symbol: "TECHM", name: "Tech Mahindra Ltd", sector: "IT", currentPrice: 1280 },
  { symbol: "LT", name: "Larsen & Toubro Ltd", sector: "Industrial", currentPrice: 3420 },
  { symbol: "ULTRACEMCO", name: "UltraTech Cement Ltd", sector: "Materials", currentPrice: 10800 },
  { symbol: "ASIANPAINT", name: "Asian Paints Ltd", sector: "Consumer", currentPrice: 2950 },
  { symbol: "NESTLEIND", name: "Nestlé India Ltd", sector: "Consumer", currentPrice: 24500 },
  { symbol: "HAL", name: "Hindustan Aeronautics Ltd", sector: "Industrial", currentPrice: 3850 },
  { symbol: "BEL", name: "Bharat Electronics Ltd", sector: "Industrial", currentPrice: 180 },
  { symbol: "DRREDDY", name: "Dr. Reddy's Laboratories Ltd", sector: "Healthcare", currentPrice: 5850 },
  { symbol: "CIPLA", name: "Cipla Ltd", sector: "Healthcare", currentPrice: 1420 },
  { symbol: "DIVISLAB", name: "Divi's Laboratories Ltd", sector: "Healthcare", currentPrice: 3850 },
  { symbol: "HDFCLIFE", name: "HDFC Life Insurance Company Ltd", sector: "Finance", currentPrice: 620 },
  { symbol: "SBILIFE", name: "SBI Life Insurance Company Ltd", sector: "Finance", currentPrice: 1480 },
  { symbol: "BAJAJFINSV", name: "Bajaj Finserv Ltd", sector: "Finance", currentPrice: 1650 },
  { symbol: "EICHERMOT", name: "Eicher Motors Ltd", sector: "Auto", currentPrice: 4250 },
  { symbol: "BAJAJ-AUTO", name: "Bajaj Auto Ltd", sector: "Auto", currentPrice: 7200 },
  { symbol: "HEROMOTOCO", name: "Hero MotoCorp Ltd", sector: "Auto", currentPrice: 4850 },
  { symbol: "BPCL", name: "Bharat Petroleum Corporation Ltd", sector: "Energy", currentPrice: 610 },
  { symbol: "HINDALCO", name: "Hindalco Industries Ltd", sector: "Materials", currentPrice: 620 },
  { symbol: "COALINDIA", name: "Coal India Ltd", sector: "Energy", currentPrice: 450 },
  { symbol: "ONGC", name: "Oil and Natural Gas Corporation Ltd", sector: "Energy", currentPrice: 260 },
  { symbol: "ADANIPORTS", name: "Adani Ports and Special Economic Zone Ltd", sector: "Industrial", currentPrice: 1250 },
  { symbol: "GRASIM", name: "Grasim Industries Ltd", sector: "Materials", currentPrice: 2350 },
  { symbol: "WIPRO", name: "Wipro Ltd", sector: "IT", currentPrice: 520 },
  { symbol: "BRITANNIA", name: "Britannia Industries Ltd", sector: "Consumer", currentPrice: 5150 },
  { symbol: "HAVELLS", name: "Havells India Ltd", sector: "Consumer", currentPrice: 1650 },
];

export function searchStocks(query: string): StockInfo[] {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  return STOCK_DB.filter(
    (s) =>
      s.symbol.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q)
  ).slice(0, 8);
}

export function getStockBySymbol(symbol: string): StockInfo | undefined {
  return STOCK_DB.find((s) => s.symbol === symbol.toUpperCase());
}

const DEFAULT_SECTORS = [
  "Technology", "Finance", "Healthcare", "Energy", "Consumer",
  "Industrial", "Utilities", "Real Estate", "Materials", "Other",
];

const SECTOR_COLORS: Record<string, string> = {
  Technology: "var(--cyan)",
  Finance: "var(--purple)",
  Healthcare: "var(--emerald)",
  Energy: "var(--warning)",
  Consumer: "var(--pink)",
  Industrial: "var(--blue)",
  Utilities: "var(--orange)",
  "Real Estate": "var(--brown)",
  Materials: "var(--yellow)",
  Other: "var(--muted)",
};

export function getSectorColor(sector: string): string {
  return SECTOR_COLORS[sector] || "var(--muted)";
}

export function getAllocationData(holdings: Holding[]): { name: string; value: number; color: string }[] {
  const sectors: Record<string, number> = {};
  let totalValue = 0;

  for (const h of holdings) {
    const val = h.quantity * h.avg_price;
    const s = h.sector || "Other";
    sectors[s] = (sectors[s] || 0) + val;
    totalValue += val;
  }

  if (totalValue === 0) return [];

  return Object.entries(sectors)
    .map(([name, value]) => ({
      name,
      value: Math.round((value / totalValue) * 100),
      color: getSectorColor(name),
    }))
    .sort((a, b) => b.value - a.value);
}

export interface CSVParseResult {
  holdings: ManualHoldingInput[];
  errors: string[];
  totalRows: number;
  parsedCount: number;
  skippedCount: number;
  detectedHeaders: string[];
  mappedHeaders: Record<string, string>;
}

const SYMBOL_HEADERS = ["symbol", "ticker", "stock_symbol", "stock", "security", "code", "scrip", "instrument", "isin"];
const QTY_HEADERS = ["quantity", "qty", "shares", "share", "qnty", "count", "holding", "units", "nos", "s数量", "sharesheld"];
const PRICE_HEADERS = ["avg_price", "avgprice", "average_price", "buy_price", "purchase_price", "cost", "price", "avg", "average", "purchaseprice", "buyprice", "avgprice", "averageprice", "costprice", "buy", "purchase", "unitcost"];
const COMPANY_HEADERS = ["company_name", "company name", "company", "name", "companyname"];
const DATE_HEADERS = ["purchase_date", "purchase date", "date", "buy_date", "buy date", "buy_date", "purchasedate", "transaction_date", "trade_date"];
const SECTOR_HEADERS = ["sector", "industry", "segment", "category", "group"];
const NOTES_HEADERS = ["notes", "note", "remarks", "comment", "comments"];

function treatHeader(raw: string): string {
  return raw.replace(/^\uFEFF/, "").replace(/["']/g, "").trim().toLowerCase();
}

function matchHeader(cleaned: string, candidates: string[]): boolean {
  return candidates.some(c => cleaned === c || cleaned.replace(/[\s_-]/g, "") === c.replace(/[\s_-]/g, ""));
}

function normalizeNumber(val: string): number | null {
  const cleaned = val.replace(/["'$€£₹,\s]/g, "").trim();
  if (!cleaned) return null;
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed) || !isFinite(parsed)) return null;
  return parsed;
}

function normalizeSymbol(val: string): string {
  return val.replace(/["'`\s,;:.!@#$%^&*()+=]/g, "").toUpperCase().trim();
}

export function parseCSV(content: string): CSVParseResult {
  const errors: string[] = [];
  const detectedHeaders: string[] = [];
  const mappedHeaders: Record<string, string> = {};

  if (!content || content.trim().length === 0) {
    return { holdings: [], errors: ["File is empty"], totalRows: 0, parsedCount: 0, skippedCount: 0, detectedHeaders, mappedHeaders };
  }

  const raw = content.replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter((l, i, arr) => l.length > 0 || i === arr.length - 1);
  if (lines.length < 2) {
    return { holdings: [], errors: ["File must contain a header row and at least one data row"], totalRows: 0, parsedCount: 0, skippedCount: 0, detectedHeaders, mappedHeaders };
  }

  const rawHeaders = lines[0].split(",").map(h => h.trim());
  detectedHeaders.push(...rawHeaders);
  const cleanedHeaders = rawHeaders.map(treatHeader);

  console.debug("[CSVParser] Detected Headers:", detectedHeaders);
  console.debug("[CSVParser] Cleaned Headers:", cleanedHeaders);

  let symbolIdx = cleanedHeaders.findIndex(h => matchHeader(h, SYMBOL_HEADERS));
  let qtyIdx = cleanedHeaders.findIndex(h => matchHeader(h, QTY_HEADERS));
  let priceIdx = cleanedHeaders.findIndex(h => matchHeader(h, PRICE_HEADERS));
  let companyIdx = cleanedHeaders.findIndex(h => matchHeader(h, COMPANY_HEADERS));
  let dateIdx = cleanedHeaders.findIndex(h => matchHeader(h, DATE_HEADERS));
  let sectorIdx = cleanedHeaders.findIndex(h => matchHeader(h, SECTOR_HEADERS));
  let notesIdx = cleanedHeaders.findIndex(h => matchHeader(h, NOTES_HEADERS));

  if (symbolIdx >= 0) mappedHeaders["symbol"] = rawHeaders[symbolIdx];
  if (qtyIdx >= 0) mappedHeaders["quantity"] = rawHeaders[qtyIdx];
  if (priceIdx >= 0) mappedHeaders["avg_price"] = rawHeaders[priceIdx];
  if (companyIdx >= 0) mappedHeaders["company_name"] = rawHeaders[companyIdx];
  if (dateIdx >= 0) mappedHeaders["purchase_date"] = rawHeaders[dateIdx];
  if (sectorIdx >= 0) mappedHeaders["sector"] = rawHeaders[sectorIdx];
  if (notesIdx >= 0) mappedHeaders["notes"] = rawHeaders[notesIdx];

  console.debug("[CSVParser] Mapped Headers:", mappedHeaders);

  if (symbolIdx === -1 || qtyIdx === -1 || priceIdx === -1) {
    console.debug("[CSVParser] Header mapping failed, attempting fallback detection...");
    const numericColumns: number[] = [];
    const textColumns: number[] = [];
    const sampleRow = lines[1].split(",").map(c => c.trim().replace(/^\uFEFF/, ""));
    sampleRow.forEach((val, idx) => {
      const num = normalizeNumber(val);
      if (num !== null) numericColumns.push(idx);
      else if (val.length > 0) textColumns.push(idx);
    });
    console.debug("[CSVParser] Fallback — text columns:", textColumns, "numeric columns:", numericColumns);

    if (textColumns.length >= 1) symbolIdx = textColumns[0];
    if (numericColumns.length >= 1) qtyIdx = numericColumns[0];
    if (numericColumns.length >= 2) priceIdx = numericColumns[1];

    if (symbolIdx >= 0) mappedHeaders["symbol (fallback)"] = rawHeaders[symbolIdx] || `column ${symbolIdx + 1}`;
    if (qtyIdx >= 0) mappedHeaders["quantity (fallback)"] = rawHeaders[qtyIdx] || `column ${qtyIdx + 1}`;
    if (priceIdx >= 0) mappedHeaders["avg_price (fallback)"] = rawHeaders[priceIdx] || `column ${priceIdx + 1}`;

    if (symbolIdx === -1 || qtyIdx === -1 || priceIdx === -1) {
      console.debug("[CSVParser] Fallback also failed. Cannot determine required columns.");
      return {
        holdings: [], errors: [
          "Could not detect required columns. Ensure CSV has columns for symbol, quantity, and avg_price.",
          `Detected headers: ${detectedHeaders.join(", ")}`,
        ],
        totalRows: 0, parsedCount: 0, skippedCount: 0, detectedHeaders, mappedHeaders,
      };
    }
  }

  const results: ManualHoldingInput[] = [];
  const totalRows = lines.length - 1;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const cols = line.split(",").map(c => c.trim().replace(/^\uFEFF/, ""));

    const rowNum = i;

    const rawSymbol = cols[symbolIdx] || "";
    const rawQty = cols[qtyIdx] || "";
    const rawPrice = cols[priceIdx] || "";
    const rawCompany = companyIdx >= 0 ? (cols[companyIdx] || "") : "";
    const rawDate = dateIdx >= 0 ? (cols[dateIdx] || "") : "";
    const rawSector = sectorIdx >= 0 ? (cols[sectorIdx] || "") : "";
    const rawNotes = notesIdx >= 0 ? (cols[notesIdx] || "") : "";

    const symbol = normalizeSymbol(rawSymbol);
    const qty = normalizeNumber(rawQty);
    const price = normalizeNumber(rawPrice);

    if (!symbol) {
      errors.push(`Row ${rowNum}: Missing stock symbol`);
      continue;
    }

    if (symbol.length < 1 || symbol.length > 20) {
      errors.push(`Row ${rowNum}: Invalid stock symbol "${symbol}"`);
      continue;
    }

    if (qty === null) {
      errors.push(`Row ${rowNum}: Missing or invalid quantity for "${symbol}"`);
      continue;
    }

    if (qty <= 0) {
      errors.push(`Row ${rowNum}: Quantity must be greater than 0 for "${symbol}"`);
      continue;
    }

    if (price === null) {
      errors.push(`Row ${rowNum}: Missing or invalid avg_price for "${symbol}"`);
      continue;
    }

    if (price <= 0) {
      errors.push(`Row ${rowNum}: Avg price must be greater than 0 for "${symbol}"`);
      continue;
    }

    const sector = rawSector.replace(/["']/g, "").trim() || (() => { const s = getStockBySymbol(symbol); return s?.sector || "Other"; })();
    const notes = rawNotes.replace(/["']/g, "").trim() || "";
    const company_name = rawCompany.replace(/["']/g, "").trim() || (() => { const s = getStockBySymbol(symbol); return s?.name || ""; })();
    const purchase_date = (() => {
      const cleaned = rawDate.replace(/["']/g, "").trim();
      if (!cleaned) return "";
      const d = new Date(cleaned);
      return isNaN(d.getTime()) ? "" : cleaned;
    })();

    results.push({ symbol, company_name, quantity: qty, avg_price: price, purchase_date, sector, notes });
  }

  console.debug("[CSVParser] Valid Holdings:", results);
  console.debug("[CSVParser] Rejected Rows:", errors);

  return {
    holdings: results,
    errors,
    totalRows,
    parsedCount: results.length,
    skippedCount: errors.length,
    detectedHeaders,
    mappedHeaders,
  };
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export function generateAnalysis(holdings: Holding[]): PortfolioAnalysisResult {
  const totalInvested = holdings.reduce((s, h) => s + h.quantity * h.avg_price, 0);
  const totalValue = holdings.reduce((s, h) => s + h.quantity * h.avg_price * (0.95 + Math.random() * 0.2), 0);
  const totalPnl = totalValue - totalInvested;

  const uniqueSectors = new Set(holdings.map((h) => h.sector || "Other")).size;
  const sectorExposure: Record<string, number> = {};
  for (const h of holdings) {
    const s = h.sector || "Other";
    sectorExposure[s] = (sectorExposure[s] || 0) + h.quantity * h.avg_price;
  }

  const diversificationScore = Math.min(100, Math.round(holdings.length * 8 + uniqueSectors * 10));
  const riskScore = Math.max(0, Math.min(100, Math.round(50 - uniqueSectors * 5 + holdings.length * 2)));
  const healthScore = Math.min(100, diversificationScore);
  const trustScore = Math.round((healthScore + (100 - riskScore)) / 2);
  const crashProbability = Math.max(1, Math.min(60, Math.round(20 - uniqueSectors * 3 + holdings.length * 1.5)));

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendations: string[] = [];

  if (holdings.length >= 5) {
    strengths.push("Well-diversified portfolio with multiple positions");
  } else {
    weaknesses.push("Portfolio is concentrated — consider adding more positions");
    recommendations.push("Add 3-5 more stocks to improve diversification");
  }

  if (uniqueSectors >= 4) {
    strengths.push("Good sector diversification across " + uniqueSectors + " sectors");
  } else {
    weaknesses.push("Limited sector exposure — spread investments across more sectors");
    recommendations.push("Consider allocating to " + (4 - uniqueSectors) + " additional sectors");
  }

  if (riskScore < 40) {
    strengths.push("Low overall risk profile suitable for long-term holding");
  } else if (riskScore > 70) {
    weaknesses.push("High risk exposure — consider hedging strategies");
    recommendations.push("Reduce position sizes or add defensive stocks");
  }

  if (totalPnl > 0) {
    strengths.push("Portfolio is performing positively with ₹" + totalPnl.toLocaleString("en-IN") + " in profits");
  } else {
    weaknesses.push("Portfolio is underwater — review underperforming positions");
    recommendations.push("Review stop-loss levels for loss-making positions");
  }

  if (holdings.length > 10) {
    weaknesses.push("Portfolio may be over-diversified — consider consolidating");
    recommendations.push("Review and trim underperforming positions");
  }

  if (strengths.length === 0) strengths.push("Portfolio has been successfully created and is ready for AI analysis");
  if (weaknesses.length === 0) weaknesses.push("No significant weaknesses detected at this time");
  if (recommendations.length === 0) recommendations.push("Continue monitoring portfolio health regularly");

  const scores = holdings.map((h) => {
    const seed = h.symbol.charCodeAt(0) + h.quantity;
    const hRisk = Math.round(20 + seededRandom(seed) * 60);
    const hCrash = Math.round(5 + seededRandom(seed + 1) * 40);
    const hHealth = Math.round(30 + seededRandom(seed + 2) * 70);
    return { symbol: h.symbol, risk_score: hRisk, crash_probability: hCrash, health_score: hHealth };
  });

  return {
    risk_score: riskScore,
    trust_score: trustScore,
    health_score: healthScore,
    crash_probability: crashProbability,
    diversification_score: diversificationScore,
    total_value: Math.round(totalValue * 100) / 100,
    total_invested: Math.round(totalInvested * 100) / 100,
    total_pnl: Math.round(totalPnl * 100) / 100,
    top_holding: holdings.reduce((a, b) =>
      a.quantity * a.avg_price > b.quantity * b.avg_price ? a : b
    ).symbol,
    sector_exposure: sectorExposure,
    strengths,
    weaknesses,
    recommendations,
    ai_confidence: Math.round(70 + Math.random() * 25),
    status: "completed",
    holdings_analyzed: holdings.length,
    scores,
  };
}

export { DEFAULT_SECTORS };
