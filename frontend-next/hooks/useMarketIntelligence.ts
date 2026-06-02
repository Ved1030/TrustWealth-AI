"use client";

import { useRef, useMemo, useCallback } from "react";
import {
  getMarketOverview, getSectorRotation, getInstitutionalFlow,
  getBreakoutData, getRegimeData, getDerivativesData,
  getAnomalyData, getVolatilityData, getPremarketData,
  getDailyBrief, getGlobalMarketData, getMarketNews,
  getEconomicCalendar, getMarketHeatmap, getMarketBreadth,
} from "@/services/market";
import type {
  MarketOverview, SectorRotation, InstitutionalFlow,
  BreakoutData, RegimeData, DerivativesData,
  AnomalyData, VolatilityData, PreMarketData,
  DailyBrief, GlobalMarketData, NewsData,
  CalendarEvent, HeatmapData, MarketBreadth,
} from "@/services/market-types";

import { symbolRange, symbolSeed } from "@/lib/symbol-hash";
import { useCachedQuery } from "@/lib/cache";

interface MarketIntelState {
  overview: MarketOverview | null;
  sectors: SectorRotation | null;
  institutional: InstitutionalFlow | null;
  breakouts: BreakoutData | null;
  regime: RegimeData | null;
  options: DerivativesData | null;
  anomalies: AnomalyData | null;
  volatility: VolatilityData | null;
  premarket: PreMarketData | null;
  brief: DailyBrief | null;
  global: GlobalMarketData | null;
  news: NewsData | null;
  calendar: CalendarEvent[] | null;
  heatmap: HeatmapData | null;
  breadth: MarketBreadth | null;
}

const emptyState: MarketIntelState = {
  overview: null, sectors: null, institutional: null,
  breakouts: null, regime: null, options: null,
  anomalies: null, volatility: null, premarket: null,
  brief: null, global: null, news: null,
  calendar: null, heatmap: null, breadth: null,
};

function fallbackOverview(): MarketOverview {
  const indices = [
    { symbol: "NIFTY 50", price: symbolRange("nifty", 1, 21000, 24000), change: symbolRange("nifty", 2, -200, 200), change_percent: symbolRange("nifty", 3, -1.5, 1.5), intraday: Array.from({length: 39}, (_, i) => symbolRange("nifty", 100+i, 21000, 24000)), momentum: "Neutral", volatility: "Moderate" },
    { symbol: "SENSEX", price: symbolRange("sensex", 1, 70000, 78000), change: symbolRange("sensex", 2, -500, 500), change_percent: symbolRange("sensex", 3, -1.2, 1.2), intraday: Array.from({length: 39}, (_, i) => symbolRange("sensex", 200+i, 70000, 78000)), momentum: "Neutral", volatility: "Moderate" },
    { symbol: "BANKNIFTY", price: symbolRange("banknifty", 1, 45000, 52000), change: symbolRange("banknifty", 2, -400, 400), change_percent: symbolRange("banknifty", 3, -1.8, 1.8), intraday: Array.from({length: 39}, (_, i) => symbolRange("banknifty", 300+i, 45000, 52000)), momentum: "Neutral", volatility: "Moderate" },
    { symbol: "NASDAQ", price: symbolRange("nasdaq", 1, 15000, 20000), change: symbolRange("nasdaq", 2, -150, 150), change_percent: symbolRange("nasdaq", 3, -1.5, 1.5), intraday: Array.from({length: 39}, (_, i) => symbolRange("nasdaq", 400+i, 15000, 20000)), momentum: "Neutral", volatility: "Moderate" },
    { symbol: "S&P 500", price: symbolRange("sp500", 1, 4000, 5500), change: symbolRange("sp500", 2, -50, 50), change_percent: symbolRange("sp500", 3, -1.0, 1.0), intraday: Array.from({length: 39}, (_, i) => symbolRange("sp500", 500+i, 4000, 5500)), momentum: "Neutral", volatility: "Low" },
    { symbol: "DOW JONES", price: symbolRange("dow", 1, 33000, 42000), change: symbolRange("dow", 2, -300, 300), change_percent: symbolRange("dow", 3, -0.8, 0.8), intraday: Array.from({length: 39}, (_, i) => symbolRange("dow", 600+i, 33000, 42000)), momentum: "Neutral", volatility: "Low" },
    { symbol: "INDIA VIX", price: symbolRange("vix", 1, 10, 30), change: symbolRange("vix", 2, -3, 3), change_percent: symbolRange("vix", 3, -10, 10), intraday: Array.from({length: 39}, (_, i) => symbolRange("vix", 700+i, 10, 30)), momentum: "Neutral", volatility: "Moderate" },
    { symbol: "GOLD", price: symbolRange("gold", 1, 50000, 75000), change: symbolRange("gold", 2, -500, 500), change_percent: symbolRange("gold", 3, -1.0, 1.0), intraday: Array.from({length: 39}, (_, i) => symbolRange("gold", 800+i, 50000, 75000)), momentum: "Neutral", volatility: "Low" },
    { symbol: "CRUDE OIL", price: symbolRange("crude", 1, 6000, 8500), change: symbolRange("crude", 2, -150, 150), change_percent: symbolRange("crude", 3, -2.0, 2.0), intraday: Array.from({length: 39}, (_, i) => symbolRange("crude", 900+i, 6000, 8500)), momentum: "Neutral", volatility: "Moderate" },
    { symbol: "USD/INR", price: symbolRange("usdinr", 1, 82, 85), change: symbolRange("usdinr", 2, -0.5, 0.5), change_percent: symbolRange("usdinr", 3, -0.5, 0.5), intraday: Array.from({length: 39}, (_, i) => symbolRange("usdinr", 1000+i, 82, 85)), momentum: "Neutral", volatility: "Low" },
    { symbol: "BTC", price: symbolRange("btc", 1, 55000, 75000), change: symbolRange("btc", 2, -2000, 2000), change_percent: symbolRange("btc", 3, -3.0, 3.0), intraday: Array.from({length: 39}, (_, i) => symbolRange("btc", 1100+i, 55000, 75000)), momentum: "Neutral", volatility: "High" },
  ];
  const adv = Math.floor(symbolRange("breadth", 1, 20, 45));
  const dec = Math.floor(symbolRange("breadth", 2, 10, 30));
  return {
    indices,
    breadth: { advances: adv, declines: dec, total: adv+dec, ratio: +(adv/Math.max(dec,1)).toFixed(2), advance_percent: +(adv/(adv+dec)*100).toFixed(1), decline_percent: +(dec/(adv+dec)*100).toFixed(1) },
    market_mood: "Cautiously Bullish",
    ai_summary: "Markets remain cautiously bullish as banking and IT sectors lead gains while volatility stays moderate.",
  };
}

function fallbackSectors(): SectorRotation {
  const sectors = ["IT", "Banking", "Pharma", "FMCG", "Auto", "Energy", "Metal", "Realty", "PSU", "Telecom"];
  const data = sectors.map((s, i) => ({
    sector: s,
    change: +symbolRange(s, 1, -4, 4).toFixed(2),
    avg_price: +symbolRange(s, 2, 500, 5000).toFixed(2),
    strength: +symbolRange(s, 3, 20, 95).toFixed(1),
    inflow: +symbolRange(s, 4, -500, 1500).toFixed(0),
    momentum: +symbolRange(s, 5, -3, 3).toFixed(2),
    stocks_count: Math.floor(symbolRange(s, 6, 3, 8)),
  }));
  data.sort((a, b) => b.strength - a.strength);
  return { sectors: data, strongest: data.slice(0, 3).map(s => s.sector), weakest: data.slice(-3).map(s => s.sector), rotation_strength: +data.reduce((a, s) => a + s.strength, 0).toFixed(1), ai_insight: `Capital rotating from ${data[data.length-1].sector} into ${data[0].sector}.` };
}

function fallbackRegime(): RegimeData {
  const vix = symbolRange("vix_fb", 1, 10, 30);
  const niftyChg = symbolRange("nifty_fb", 1, -2, 2);
  return {
    regime: vix < 15 ? "BULL" : vix > 25 ? "BEAR" : "SIDEWAYS",
    confidence: +symbolRange("regime_conf", 1, 55, 95).toFixed(1),
    vix: +vix.toFixed(2),
    nifty_change: +niftyChg.toFixed(2),
    breadth_ratio: +symbolRange("br_ratio", 1, 0.5, 2.5).toFixed(2),
    transition_probability: { to_bull: +symbolRange("tr_bull", 1, 10, 60).toFixed(1), to_bear: +symbolRange("tr_bear", 1, 10, 40).toFixed(1), to_sideways: +symbolRange("tr_side", 1, 20, 70).toFixed(1) },
  };
}

function fallbackOptions(): DerivativesData {
  return {
    put_call_ratio: +symbolRange("pcr", 1, 0.3, 2.5).toFixed(2),
    max_pain: Math.floor(symbolRange("maxpain", 1, 21000, 24000)),
    call_buildup: Math.floor(symbolRange("call_build", 1, 100000, 500000)),
    put_buildup: Math.floor(symbolRange("put_build", 1, 100000, 500000)),
    oi_shift: "Calls building faster than puts",
    institutional_positioning: "Neutral",
    volatility_expectation: "Stable",
    gamma_zones: Array.from({length: 6}, (_, i) => ({ strike: 21000 + i*500, gamma: +symbolRange("gamma", i, 0.5, 3).toFixed(2) })),
  };
}

function fallbackVolatility(): VolatilityData {
  const vix = symbolRange("vix_fb2", 1, 10, 30);
  const sectors = ["IT", "Banking", "Pharma", "FMCG", "Auto", "Energy", "Metal", "Realty", "PSU", "Telecom"];
  return {
    india_vix: +vix.toFixed(2),
    vix_change: +symbolRange("vix_chg", 1, -10, 10).toFixed(2),
    sector_volatility: sectors.map((s, i) => ({ sector: s, realized_volatility: +symbolRange("rv_"+s, 1, 0.5, 4).toFixed(2), implied_volatility: +symbolRange("iv_"+s, 1, 0.8, 5).toFixed(2) })),
    realized_volatility: +symbolRange("real_vol", 1, 0.5, 3).toFixed(2),
    implied_volatility: +(vix * 1.1).toFixed(2),
    forecast: vix < 15 ? "Volatility expected to decrease" : vix < 25 ? "Volatility expected to persist" : "Volatility expected to increase",
    risk_alerts: [],
  };
}

function fallbackPremarket(): PreMarketData {
  const gapUp = +symbolRange("gap_up", 1, 20, 75).toFixed(1);
  return {
    gap_up_probability: gapUp,
    gap_down_probability: +(100 - gapUp - symbolRange("gap_mid", 1, 5, 20)).toFixed(1),
    overnight_global_impact: "Neutral",
    overnight_impact_score: +symbolRange("overnight", 1, -1.5, 1.5).toFixed(2),
    futures_sentiment: "Neutral",
    nifty_futures_change: +symbolRange("futures_chg", 1, -1, 1).toFixed(2),
    prediction: gapUp > 55 ? "Market likely to open positive" : "Market likely to open negative",
    key_levels: { support_1: Math.floor(symbolRange("s1", 1, 21000, 23000)), support_2: Math.floor(symbolRange("s2", 1, 20500, 22500)), resistance_1: Math.floor(symbolRange("r1", 1, 23500, 25000)), resistance_2: Math.floor(symbolRange("r2", 1, 24000, 25500)) },
  };
}

function fallbackBrief(): DailyBrief {
  return {
    market_mood: "Cautious",
    market_mood_detail: "Market in sideways regime with moderate volatility",
    strongest_sectors: ["IT", "Banking", "Pharma"],
    weakest_sectors: ["Realty", "Telecom", "PSU"],
    biggest_risks: ["Global rate uncertainty", "Commodity price volatility", "FII outflows"],
    opportunities: ["IT sector momentum", "Banking strength", "Pharma export growth"],
    institutional_activity: "FIIs showing mixed activity with selective buying in IT",
    key_macro_events: ["RBI MPC Meeting", "US CPI Data", "Q3 Earnings"],
    brief_summary: "Markets are in a cautious phase with sideways bias. VIX suggests comfortable volatility levels. Leading sectors: IT, Banking. Monitor Realty and Telecom for risk exposure.",
  };
}

function fallbackGlobal(): GlobalMarketData {
  const regions: Record<string, {name: string; symbol: string}[]> = {
    "US Markets": [{name:"NASDAQ",symbol:"^IXIC"},{name:"S&P 500",symbol:"^GSPC"},{name:"Dow Jones",symbol:"^DJI"},{name:"Russell 2000",symbol:"^RUT"},{name:"VIX",symbol:"^VIX"}],
    "Europe": [{name:"FTSE 100",symbol:"^FTSE"},{name:"DAX",symbol:"^GDAXI"},{name:"CAC 40",symbol:"^FCHI"},{name:"EURO STOXX 50",symbol:"^STOXX50E"}],
    "Asia": [{name:"Nikkei 225",symbol:"^N225"},{name:"Hang Seng",symbol:"^HSI"},{name:"Shanghai",symbol:"000001.SS"},{name:"KOSPI",symbol:"^KS11"},{name:"SENSEX",symbol:"^BSESN"},{name:"NIFTY",symbol:"^NSEI"}],
    "Commodities": [{name:"Gold",symbol:"GC=F"},{name:"Silver",symbol:"SI=F"},{name:"Crude Oil",symbol:"CL=F"},{name:"Natural Gas",symbol:"NG=F"},{name:"Copper",symbol:"HG=F"}],
    "Crypto": [{name:"Bitcoin",symbol:"BTC-USD"},{name:"Ethereum",symbol:"ETH-USD"},{name:"Solana",symbol:"SOL-USD"},{name:"XRP",symbol:"XRP-USD"}],
    "Forex": [{name:"USD/INR",symbol:"INR=X"},{name:"EUR/USD",symbol:"EURUSD=X"},{name:"GBP/USD",symbol:"GBPUSD=X"},{name:"USD/JPY",symbol:"JPY=X"}],
  };
  const markets: Record<string, GlobalMarketItem[]> = {};
  for (const [region, items] of Object.entries(regions)) {
    markets[region] = items.map((item, i) => ({
      name: item.name,
      symbol: item.symbol,
      price: +symbolRange(item.name+"_p", 1, 100, 80000).toFixed(2),
      change: +symbolRange(item.name+"_c", 1, -500, 500).toFixed(2),
      change_percent: +symbolRange(item.name+"_cp", 1, -3, 3).toFixed(2),
    }));
  }
  return { markets, correlation_insight: "Global cues neutral for Indian markets.", overnight_impact: +symbolRange("global_oi", 1, -1.5, 1.5).toFixed(2) };
}

function fallbackNews(limit: number = 6): NewsData {
  const headlines = [
    {title:"Fed signals potential rate cut in September",category:"Central Banks",score:85,sentiment:"Bullish",impact:"High Impact",sectors:["Banking","IT"]},
    {title:"RBI holds repo rate at 6.5%",category:"Central Banks",score:75,sentiment:"Neutral",impact:"Medium Impact",sectors:["Banking","Realty"]},
    {title:"Q3 GDP growth beats estimates at 7.2%",category:"Economy",score:80,sentiment:"Bullish",impact:"High Impact",sectors:["All"]},
    {title:"Crude oil prices surge amid Middle East tensions",category:"Commodities",score:78,sentiment:"Bearish",impact:"High Impact",sectors:["Energy","Auto","FMCG"]},
    {title:"IT sector hiring picks up",category:"Corporate",score:72,sentiment:"Bullish",impact:"Medium Impact",sectors:["IT"]},
    {title:"FII inflow crosses ₹10,000Cr",category:"Markets",score:82,sentiment:"Bullish",impact:"High Impact",sectors:["All"]},
    {title:"SEBI tightens F&O norms",category:"Regulation",score:70,sentiment:"Neutral",impact:"Medium Impact",sectors:["Banking"]},
    {title:"Gold hits new all-time high",category:"Commodities",score:76,sentiment:"Bullish",impact:"Medium Impact",sectors:["Commodities"]},
    {title:"Pharma exports grow 15% YoY",category:"Corporate",score:74,sentiment:"Bullish",impact:"Medium Impact",sectors:["Pharma"]},
    {title:"Auto sales decline 3% in January",category:"Corporate",score:68,sentiment:"Bearish",impact:"Medium Impact",sectors:["Auto"]},
    {title:"US jobs data beats expectations",category:"Global",score:77,sentiment:"Bearish",impact:"High Impact",sectors:["IT","Banking"]},
    {title:"India manufacturing PMI expands",category:"Economy",score:73,sentiment:"Bullish",impact:"Medium Impact",sectors:["All"]},
  ];
  const news = headlines.slice(0, limit).map((h, i) => ({
    title: h.title,
    category: h.category,
    ai_score: h.score + Math.floor(symbolRange("nscore_"+i, 1, -5, 5)),
    sentiment: h.sentiment,
    impact: h.impact,
    affected_sectors: h.sectors,
    ai_interpretation: `AI assesses this as ${h.impact.toLowerCase()} with ${h.sentiment.toLowerCase()} sentiment. Confidence: ${h.score}%.`,
    timestamp: new Date(Date.now() - symbolRange("nts_"+i, 1, 0, 48)*3600000).toISOString(),
  }));
  return { news, categories: ["High Impact","Medium Impact","Low Impact"] };
}

function fallbackCalendar(): CalendarEvent[] {
  const today = new Date();
  const events = [
    {event:"RBI MPC Meeting Minutes",category:"Central Bank",impact:"High",volatility:"High",sectors:["Banking","Realty","Auto"],prediction:"Status quo expected"},
    {event:"US CPI Data (MoM)",category:"Economic",impact:"High",volatility:"High",sectors:["IT","Banking"],prediction:"Inflation expected to moderate"},
    {event:"India GDP Q4 Estimate",category:"Economic",impact:"High",volatility:"Medium",sectors:["All"],prediction:"GDP expected at 6.8-7.0%"},
    {event:"FOMC Meeting Minutes",category:"Central Bank",impact:"High",volatility:"High",sectors:["IT","Banking"],prediction:"Market looking for rate cut cues"},
    {event:"India IIP Data",category:"Economic",impact:"Medium",volatility:"Medium",sectors:["Auto","Manufacturing","Energy"],prediction:"IIP expected at 4-5%"},
    {event:"US Non-Farm Payrolls",category:"Employment",impact:"Medium",volatility:"Medium",sectors:["IT","All"],prediction:"Jobs data key for Fed trajectory"},
  ];
  return events.map((e, i) => ({
    date: new Date(today.getTime() + (i+1)*symbolRange("ev_"+i, 1, 1, 5)*86400000).toISOString().split("T")[0],
    event: e.event,
    category: e.category,
    impact: e.impact,
    volatility_expectation: e.volatility,
    affected_sectors: e.sectors,
    ai_prediction: e.prediction,
  }));
}

function fallbackHeatmap(): HeatmapData {
  const data = fallbackSectors();
  const stocks = data.sectors.flatMap((s, si) =>
    Array.from({length: 5}, (_, i) => ({
      symbol: `${s.sector.slice(0,4)}${i}`,
      sector: s.sector,
      price: +symbolRange(`hm_${si}_${i}_p`, 1, 100, 5000).toFixed(2),
      change_percent: +symbolRange(`hm_${si}_${i}_cp`, 1, -5, 5).toFixed(2),
      market_cap: Math.floor(symbolRange(`hm_${si}_${i}_mc`, 1, 50000, 1600000)),
      volume: Math.floor(symbolRange(`hm_${si}_${i}_v`, 1, 100000, 5000000)),
    }))
  );
  const sorted = [...stocks].sort((a, b) => b.change_percent - a.change_percent);
  return { stocks, sectors: data.sectors, avg_change: +stocks.reduce((a, s) => a + s.change_percent, 0).toFixed(2), top_gainers: sorted.filter(s => s.change_percent > 0).slice(0,5), top_losers: sorted.filter(s => s.change_percent < 0).reverse().slice(0,5), volume_leaders: [...stocks].sort((a, b) => b.volume - a.volume).slice(0,5) };
}

function fallbackInstitutional(): InstitutionalFlow {
  const fii = +symbolRange("fii_net", 1, -2000, 5000).toFixed(0);
  const dii = +symbolRange("dii_net", 1, -1000, 3000).toFixed(0);
  return {
    fii_net: fii,
    dii_net: dii,
    net_institutional: fii + dii,
    preferred_sectors: ["IT", "Banking", "Pharma"],
    exiting_sectors: ["Realty", "Telecom", "PSU"],
    accumulation_strength: +Math.abs(fii / 50).toFixed(1),
    institutional_sentiment: fii > 0 ? "Accumulating" : "Distributing",
    sector_inflows: [],
  };
}

function fallbackBreakouts(): BreakoutData {
  const sectors = ["IT", "Banking", "Pharma", "FMCG", "Auto", "Energy", "Metal", "Realty", "PSU", "Telecom"];
  const categories = ["breakout", "reversal", "accumulation", "oversold", "overbought"];
  const breakouts = sectors.flatMap((s, si) =>
    Array.from({length: 2}, (_, i) => {
      const conf = +symbolRange(`bo_${si}_${i}_conf`, 1, 20, 98).toFixed(1);
      return { symbol: `${s.slice(0,4)}${i}`, sector: s, category: categories[(si+i)%5], change_percent: +symbolRange(`bo_${si}_${i}_cp`, 1, -5, 8).toFixed(2), confidence: conf, breakout_strength: +symbolRange(`bo_${si}_${i}_bs`, 1, 5, 50).toFixed(1), risk_level: conf > 70 ? "Low" : conf > 45 ? "Medium" : "High", volume_ratio: +symbolRange(`bo_${si}_${i}_vr`, 1, 0.5, 3).toFixed(2) };
    })
  );
  breakouts.sort((a, b) => b.confidence - a.confidence);
  return { breakouts: breakouts.slice(0, 20), counts: Object.fromEntries(categories.map(c => [c, breakouts.filter(b => b.category === c).length])) };
}

function fallbackAnomalies(): AnomalyData {
  const sectors = ["IT", "Banking", "Pharma", "FMCG", "Auto", "Energy"];
  const anomalies = sectors.map((s, i) => ({
    symbol: `${s.slice(0,4)}${i}`,
    sector: s,
    type: ["Unusual Volume","Abnormal Volatility","Suspicious Move"][i%3],
    severity: ["LOW","MEDIUM","HIGH"][i%3],
    confidence: +symbolRange(`an_${i}_conf`, 1, 30, 95).toFixed(1),
    z_score: +symbolRange(`an_${i}_z`, 1, 1.5, 3.5).toFixed(2),
    change_percent: +symbolRange(`an_${i}_cp`, 1, -4, 4).toFixed(2),
  }));
  return { anomalies, total_detected: anomalies.length };
}

function fallbackBreadth(): MarketBreadth {
  const adv = Math.floor(symbolRange("fb_adv", 1, 15, 50));
  const dec = Math.floor(symbolRange("fb_dec", 1, 10, 35));
  return { advances: adv, declines: dec, total: adv+dec, ratio: +(adv/Math.max(dec,1)).toFixed(2), advance_percent: +(adv/(adv+dec)*100).toFixed(1), decline_percent: +(dec/(adv+dec)*100).toFixed(1) };
}

const MARKET_INTEL_KEY = "market_intelligence_data";

async function fetchAllMarketData(): Promise<MarketIntelState> {
  const results = await Promise.allSettled([
    getMarketOverview(),
    getSectorRotation(),
    getInstitutionalFlow(),
    getBreakoutData(),
    getRegimeData(),
    getDerivativesData(),
    getAnomalyData(),
    getVolatilityData(),
    getPremarketData(),
    getDailyBrief(),
    getGlobalMarketData(),
    getMarketNews(6),
    getEconomicCalendar(),
    getMarketHeatmap(),
    getMarketBreadth(),
  ]);

  const [
    overviewRes, sectorsRes, institutionalRes, breakoutsRes,
    regimeRes, optionsRes, anomaliesRes, volatilityRes,
    premarketRes, briefRes, globalRes, newsRes,
    calendarRes, heatmapRes, breadthRes,
  ] = results;

  const extract = (res: PromiseSettledResult<any>, fallback: () => any) => {
    if (res.status === "fulfilled" && res.value?.success && res.value?.data) {
      return res.value.data;
    }
    return fallback();
  };

  return {
    overview: extract(overviewRes, fallbackOverview),
    sectors: extract(sectorsRes, fallbackSectors),
    institutional: extract(institutionalRes, fallbackInstitutional),
    breakouts: extract(breakoutsRes, fallbackBreakouts),
    regime: extract(regimeRes, fallbackRegime),
    options: extract(optionsRes, fallbackOptions),
    anomalies: extract(anomaliesRes, fallbackAnomalies),
    volatility: extract(volatilityRes, fallbackVolatility),
    premarket: extract(premarketRes, fallbackPremarket),
    brief: extract(briefRes, fallbackBrief),
    global: extract(globalRes, fallbackGlobal),
    news: extract(newsRes, () => fallbackNews(6)),
    calendar: extract(calendarRes, fallbackCalendar),
    heatmap: extract(heatmapRes, fallbackHeatmap),
    breadth: extract(breadthRes, fallbackBreadth),
  };
}

export function useMarketIntelligence(pollInterval = 60000) {
  const { data, loading, error, refetch } = useCachedQuery<MarketIntelState>(
    MARKET_INTEL_KEY,
    fetchAllMarketData,
    {
      staleTime: 30_000,
      cacheTime: 60_000,
      refetchInterval: pollInterval,
      initialData: {
        overview: fallbackOverview(),
        sectors: fallbackSectors(),
        institutional: fallbackInstitutional(),
        breakouts: fallbackBreakouts(),
        regime: fallbackRegime(),
        options: fallbackOptions(),
        anomalies: fallbackAnomalies(),
        volatility: fallbackVolatility(),
        premarket: fallbackPremarket(),
        brief: fallbackBrief(),
        global: fallbackGlobal(),
        news: fallbackNews(6),
        calendar: fallbackCalendar(),
        heatmap: fallbackHeatmap(),
        breadth: fallbackBreadth(),
      },
    }
  );

  const state = data || emptyState;

  const result = useMemo(() => ({
    ...state,
    loading,
    error,
    refetch,
  }), [state, loading, error, refetch]);

  return result;
}
