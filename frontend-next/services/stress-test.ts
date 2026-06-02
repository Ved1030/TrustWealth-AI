import api from "./api";
import type {
  Holding, PortfolioSummary, CrashScenario, SimulationParams,
  SimulationResult, RecoveryData, DefenseAction, SurvivalScoreData,
  BlackSwanData, SectorShockData, HistoricalReplay, MarketStressData,
  WeaknessData, CrisisTimelineData, DefensiveAsset, CorrelationData,
  HedgeSimulation, PanicIndicatorData, FinalAction, StressTestResult,
} from "@/types/stress-test";

const SECTOR_BETAS: Record<string, number> = {
  IT: 1.15, Banking: 1.25, FMCG: 0.65, Pharma: 0.75,
  Energy: 1.05, Auto: 1.10, Realty: 1.40, PSU: 1.00,
  Telecom: 1.20, Metal: 1.30, Media: 1.10, Utilities: 0.55,
  Insurance: 0.85, Consumer: 0.70, Chemicals: 0.90,
  Others: 1.00,
};

const SECTOR_VOLATILITIES: Record<string, number> = {
  IT: 0.28, Banking: 0.32, FMCG: 0.16, Pharma: 0.20,
  Energy: 0.26, Auto: 0.27, Realty: 0.38, PSU: 0.24,
  Telecom: 0.30, Metal: 0.35, Media: 0.29, Utilities: 0.14,
  Insurance: 0.22, Consumer: 0.18, Chemicals: 0.23,
  Others: 0.25,
};

const HISTORICAL_CRASHES: Record<string, { drawdown: number; duration: number; recovery: number; sectors: Record<string, number> }> = {
  '2008 Financial Crisis': {
    drawdown: -55, duration: 18, recovery: 72,
    sectors: { Banking: -65, Realty: -70, Auto: -55, Metal: -60, IT: -30, FMCG: -25, Pharma: -20, Energy: -40, Telecom: -50, Media: -55, PSU: -45, Utilities: -20, Insurance: -35, Consumer: -28, Chemicals: -35 },
  },
  'COVID Crash': {
    drawdown: -38, duration: 3, recovery: 12,
    sectors: { Banking: -45, Realty: -50, Auto: -42, Metal: -35, IT: -25, FMCG: -18, Pharma: -8, Energy: -40, Telecom: -30, Media: -38, PSU: -32, Utilities: -15, Insurance: -30, Consumer: -16, Chemicals: -28 },
  },
  'Banking Collapse': {
    drawdown: -45, duration: 12, recovery: 48,
    sectors: { Banking: -70, Realty: -55, Auto: -35, Metal: -30, IT: -15, FMCG: -10, Pharma: -12, Energy: -25, Telecom: -20, Media: -25, PSU: -35, Utilities: -10, Insurance: -40, Consumer: -12, Chemicals: -18 },
  },
  'Oil Crisis': {
    drawdown: -30, duration: 8, recovery: 24,
    sectors: { Banking: -20, Realty: -25, Auto: -35, Metal: -30, IT: -10, FMCG: -8, Pharma: -5, Energy: -55, Telecom: -15, Media: -18, PSU: -40, Utilities: -15, Insurance: -12, Consumer: -8, Chemicals: -10 },
  },
  'AI Bubble Burst': {
    drawdown: -35, duration: 10, recovery: 36,
    sectors: { Banking: -15, Realty: -10, Auto: -20, Metal: -15, IT: -55, FMCG: -5, Pharma: -8, Energy: -12, Telecom: -40, Media: -25, PSU: -10, Utilities: -5, Insurance: -8, Consumer: -6, Chemicals: -10 },
  },
  'Fed Rate Shock': {
    drawdown: -25, duration: 6, recovery: 18,
    sectors: { Banking: -40, Realty: -50, Auto: -30, Metal: -25, IT: -15, FMCG: -10, Pharma: -8, Energy: -20, Telecom: -18, Media: -20, PSU: -15, Utilities: -12, Insurance: -25, Consumer: -12, Chemicals: -15 },
  },
  'Geopolitical War': {
    drawdown: -40, duration: 14, recovery: 40,
    sectors: { Banking: -35, Realty: -40, Auto: -45, Metal: -30, IT: -20, FMCG: -15, Pharma: -10, Energy: -60, Telecom: -25, Media: -30, PSU: -50, Utilities: -20, Insurance: -28, Consumer: -18, Chemicals: -25 },
  },
  'NIFTY -10%': {
    drawdown: -10, duration: 2, recovery: 6,
    sectors: { Banking: -14, Realty: -16, Auto: -12, Metal: -13, IT: -8, FMCG: -5, Pharma: -4, Energy: -10, Telecom: -11, Media: -12, PSU: -9, Utilities: -4, Insurance: -7, Consumer: -5, Chemicals: -8 },
  },
  'NIFTY -20%': {
    drawdown: -20, duration: 4, recovery: 12,
    sectors: { Banking: -28, Realty: -32, Auto: -24, Metal: -26, IT: -15, FMCG: -10, Pharma: -8, Energy: -20, Telecom: -22, Media: -24, PSU: -18, Utilities: -8, Insurance: -14, Consumer: -10, Chemicals: -16 },
  },
  'US Recession': {
    drawdown: -35, duration: 12, recovery: 36,
    sectors: { Banking: -45, Realty: -40, Auto: -38, Metal: -35, IT: -25, FMCG: -12, Pharma: -10, Energy: -30, Telecom: -28, Media: -32, PSU: -25, Utilities: -10, Insurance: -30, Consumer: -14, Chemicals: -22 },
  },
  'Tech Sector Collapse': {
    drawdown: -40, duration: 14, recovery: 48,
    sectors: { Banking: -15, Realty: -10, Auto: -18, Metal: -12, IT: -60, FMCG: -5, Pharma: -6, Energy: -10, Telecom: -45, Media: -20, PSU: -8, Utilities: -4, Insurance: -8, Consumer: -5, Chemicals: -8 },
  },
};

const SCENARIOS: CrashScenario[] = [
  { id: '2008', name: '2008 Financial Crisis', severity: 55, description: 'Systemic banking collapse and global recession' },
  { id: 'covid', name: 'COVID Crash', severity: 38, description: 'Pandemic-driven market crash and economic shutdown' },
  { id: 'banking', name: 'Banking Collapse', severity: 45, description: 'Banking sector crisis and credit freeze' },
  { id: 'oil', name: 'Oil Crisis', severity: 30, description: 'Crude oil price shock and energy sector collapse' },
  { id: 'ai_bubble', name: 'AI Bubble Burst', severity: 35, description: 'Tech/AI valuation collapse and sector rotation' },
  { id: 'fed', name: 'Fed Rate Shock', severity: 25, description: 'Aggressive rate hike cycle and liquidity tightening' },
  { id: 'war', name: 'Geopolitical War', severity: 40, description: 'Geopolitical conflict and supply chain disruption' },
  { id: 'nifty10', name: 'NIFTY -10%', severity: 10, description: 'Moderate market correction scenario' },
  { id: 'nifty20', name: 'NIFTY -20%', severity: 20, description: 'Significant market correction scenario' },
  { id: 'recession', name: 'US Recession', severity: 35, description: 'US-led global economic recession' },
  { id: 'tech', name: 'Tech Sector Collapse', severity: 40, description: 'Technology sector valuation crash' },
];

export function getScenarios(): CrashScenario[] {
  return SCENARIOS;
}

export const SAMPLE_HOLDINGS: Holding[] = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', sector: 'Energy', quantity: 120, avgPrice: 2450, ltp: 2875, change: 3.2, weight: 0 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT', quantity: 45, avgPrice: 3850, ltp: 4120, change: 1.8, weight: 0 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', sector: 'Banking', quantity: 200, avgPrice: 1580, ltp: 1660, change: -0.5, weight: 0 },
  { symbol: 'INFY', name: 'Infosys', sector: 'IT', quantity: 300, avgPrice: 1420, ltp: 1590, change: 2.1, weight: 0 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', sector: 'Banking', quantity: 180, avgPrice: 1050, ltp: 1180, change: 0.9, weight: 0 },
  { symbol: 'ITC', name: 'ITC', sector: 'FMCG', quantity: 500, avgPrice: 430, ltp: 482, change: -1.2, weight: 0 },
];

function computeWeights(holdings: Holding[]): Holding[] {
  const totalValue = holdings.reduce((s, h) => s + h.ltp * h.quantity, 0);
  return holdings.map(h => ({ ...h, weight: totalValue > 0 ? (h.ltp * h.quantity) / totalValue : 0 }));
}

function getSectorExposure(holdings: Holding[]): Record<string, number> {
  const total = holdings.reduce((s, h) => s + h.ltp * h.quantity, 0);
  const exposure: Record<string, number> = {};
  holdings.forEach(h => {
    exposure[h.sector] = (exposure[h.sector] || 0) + (h.ltp * h.quantity) / total;
  });
  return exposure;
}

function getSectorFromCrash(scenarioName: string, sector: string): number {
  for (const [key, crash] of Object.entries(HISTORICAL_CRASHES)) {
    if (scenarioName.includes(key) || key.includes(scenarioName) || scenarioName === key) {
      return crash.sectors[sector] ?? crash.drawdown;
    }
  }
  const matched = Object.entries(HISTORICAL_CRASHES).find(([k]) =>
    scenarioName.toLowerCase().includes(k.toLowerCase().split(' ')[0]) ||
    k.toLowerCase().includes(scenarioName.toLowerCase().split(' ')[0])
  );
  return matched ? (matched[1].sectors[sector] ?? matched[1].drawdown) : -30;
}

function getCrashData(scenarioName: string) {
  for (const [key, crash] of Object.entries(HISTORICAL_CRASHES)) {
    if (scenarioName.includes(key) || key.includes(scenarioName) || scenarioName === key) {
      return crash;
    }
  }
  const matched = Object.entries(HISTORICAL_CRASHES).find(([k]) =>
    scenarioName.toLowerCase().includes(k.toLowerCase().split(' ')[0]) ||
    k.toLowerCase().includes(scenarioName.toLowerCase().split(' ')[0])
  );
  return matched ? matched[1] : { drawdown: -30, duration: 6, recovery: 24, sectors: {} };
}

function simulateDamage(holdings: Holding[], scenarioName: string, severity: number, duration: number): SimulationResult {
  const crisis = getCrashData(scenarioName);
  const totalBefore = holdings.reduce((s, h) => s + h.ltp * h.quantity, 0);
  const sectorExposure = getSectorExposure(holdings);
  const weightedBeta = holdings.reduce((s, h) => s + (SECTOR_BETAS[h.sector] ?? 1) * h.weight, 0);
  const severityMultiplier = severity / Math.abs(crisis.drawdown);

  const sectorDamage: Record<string, { before: number; after: number; damage: number }> = {};
  holdings.forEach(h => {
    const baseHit = getSectorFromCrash(scenarioName, h.sector);
    const betaAdjusted = baseHit * (SECTOR_BETAS[h.sector] ?? 1) / 1.0;
    const hit = betaAdjusted * severityMultiplier;
    const loss = h.ltp * h.quantity * (Math.abs(hit) / 100);
    if (!sectorDamage[h.sector]) {
      const sectorTotal = holdings.filter(x => x.sector === h.sector).reduce((s, x) => s + x.ltp * x.quantity, 0);
      sectorDamage[h.sector] = { before: sectorTotal, after: sectorTotal, damage: 0 };
    }
    sectorDamage[h.sector].after -= loss;
    sectorDamage[h.sector].damage += loss;
  });

  const totalAfter = Object.values(sectorDamage).reduce((s, sd) => s + sd.after, 0);
  const totalLoss = totalBefore - totalAfter;
  const lossPercent = totalBefore > 0 ? (totalLoss / totalBefore) * 100 : 0;

  const holdingsWithLoss = holdings.map(h => {
    const baseHit = getSectorFromCrash(scenarioName, h.sector);
    const betaAdjusted = baseHit * (SECTOR_BETAS[h.sector] ?? 1) / 1.0;
    const hit = betaAdjusted * severityMultiplier;
    const loss = h.ltp * h.quantity * (Math.abs(hit) / 100);
    return { ...h, loss, lossPercent: Math.abs(hit) };
  });

  const sortedByLoss = [...holdingsWithLoss].sort((a, b) => b.loss - a.loss);
  const topLosers = sortedByLoss.slice(0, 3).map(h => ({ symbol: h.symbol, name: h.name, loss: h.lossPercent, sector: h.sector }));
  const resilient = [...holdingsWithLoss].sort((a, b) => a.lossPercent - b.lossPercent).slice(0, 3)
    .map(h => ({ symbol: h.symbol, name: h.name, loss: h.lossPercent, sector: h.sector }));

  const recoveryTime = Math.round(crisis.duration * severityMultiplier * (1 + (weightedBeta - 1) * 0.3));
  const survivalProbability = Math.max(5, Math.min(95, 100 - lossPercent * 1.5 - (recoveryTime > 12 ? 10 : 0) + (weightedBeta < 0.9 ? 15 : 0)));
  const defensiveRating = Math.max(1, Math.min(100, 100 - weightedBeta * 40 - lossPercent * 0.5 + (survivalProbability > 50 ? 20 : 0)));

  const waterfallData = holdings.map(h => {
    const baseHit = getSectorFromCrash(scenarioName, h.sector);
    const betaAdjusted = baseHit * (SECTOR_BETAS[h.sector] ?? 1) / 1.0;
    const hit = betaAdjusted * severityMultiplier;
    const loss = h.ltp * h.quantity * (Math.abs(hit) / 100);
    return { name: h.symbol, value: loss, isLoss: true };
  });

  const cascadeMap: Record<string, string[]> = {
    'Banking': ['NBFC', 'Realty', 'Consumption'],
    'Realty': ['Banking', 'Consumption', 'Metal'],
    'IT': ['Telecom', 'Media', 'Consumer'],
    'Energy': ['Auto', 'Metal', 'Chemicals'],
    'Auto': ['Metal', 'Energy', 'Consumption'],
    'FMCG': ['Consumer', 'Pharma', 'Telecom'],
    'Metal': ['Auto', 'Realty', 'Energy'],
    'Telecom': ['IT', 'Media', 'Consumer'],
    'Pharma': ['FMCG', 'Chemicals', 'Consumer'],
    'Media': ['IT', 'Telecom', 'Consumer'],
  };

  const damageCascade: { from: string; to: string; severity: number }[] = [];
  const topSectors = Object.entries(sectorDamage).sort((a, b) => b[1].damage - a[1].damage).slice(0, 3);
  topSectors.forEach(([sector, sd]) => {
    const cascadeTargets = cascadeMap[sector] ?? [];
    cascadeTargets.forEach(target => {
      damageCascade.push({
        from: sector,
        to: target,
        severity: Math.min(100, Math.round((sd.damage / totalBefore) * 200)),
      });
    });
  });

  return {
    expectedLoss: totalLoss,
    expectedLossPercent: Math.round(lossPercent * 10) / 10,
    estimatedDrawdown: Math.round(Math.abs(crisis.drawdown * severityMultiplier) * 10) / 10,
    recoveryTime,
    survivalProbability: Math.round(survivalProbability),
    aiConfidence: Math.round(Math.min(95, 70 + severityMultiplier * 10 - (holdings.length < 3 ? 15 : 0))),
    defensiveRating: Math.round(defensiveRating),
    portfolioBefore: totalBefore,
    portfolioAfter: Math.max(0, totalAfter),
    sectorDamage,
    topLosers,
    resilientHoldings: resilient,
    damageCascade,
    waterfallData,
  };
}

function computeRecovery(holdings: Holding[], sim: SimulationResult): RecoveryData {
  const weightedBeta = holdings.reduce((s, h) => s + (SECTOR_BETAS[h.sector] ?? 1) * h.weight, 0);
  const crisis = getCrashData('');
  const recoveryMonths = Math.round(sim.recoveryTime * (1 + Math.max(0, weightedBeta - 0.8) * 0.3));

  const fasterBeta = holdings.filter(h => (SECTOR_BETAS[h.sector] ?? 1) < 0.9);
  const sortedByBeta = [...holdings].sort((a, b) => (SECTOR_BETAS[a.sector] ?? 1) - (SECTOR_BETAS[b.sector] ?? 1));
  const fastestRecovery = sortedByBeta.slice(0, 3).map(h => ({
    symbol: h.symbol,
    name: h.name,
    months: Math.round(recoveryMonths * (1 - ((1 - (SECTOR_BETAS[h.sector] ?? 1)) * 0.3))),
    sector: h.sector,
  }));

  const sectorRebound: Record<string, number> = {};
  holdings.forEach(h => {
    const baseHit = getSectorFromCrash('', h.sector);
    sectorRebound[h.sector] = Math.max(0, Math.min(100, 100 + (baseHit || -30) * 0.8 + (SECTOR_VOLATILITIES[h.sector] ?? 0.25) * 50));
  });
  const strongestSectors = Object.entries(sectorRebound)
    .map(([sector, reboundStrength]) => ({ sector, reboundStrength: Math.round(reboundStrength) }))
    .sort((a, b) => b.reboundStrength - a.reboundStrength);

  const reboundConfidence = Math.round(Math.min(95, 60 + (1 / (weightedBeta || 1)) * 20 - (recoveryMonths > 24 ? 10 : 0)));

  return {
    recoveryMonths,
    historicalProbability: Math.round(Math.min(95, Math.max(30, 80 - recoveryMonths * 1.5 + (fasterBeta.length > 1 ? 10 : 0)))),
    fastestRecovery,
    strongestSectors,
    reboundConfidence,
  };
}

function computeDefenseActions(holdings: Holding[], sim: SimulationResult): DefenseAction[] {
  const weightedBeta = holdings.reduce((s, h) => s + (SECTOR_BETAS[h.sector] ?? 1) * h.weight, 0);
  const sectorExp = getSectorExposure(holdings);
  const hasBanking = sectorExp['Banking'] != null && sectorExp['Banking'] > 0.15;
  const hasRealty = sectorExp['Realty'] != null && sectorExp['Realty'] > 0.1;
  const hasIT = sectorExp['IT'] != null && sectorExp['IT'] > 0.25;
  const hasEnergy = sectorExp['Energy'] != null && sectorExp['Energy'] > 0.2;

  const actions: DefenseAction[] = [];

  if (weightedBeta > 1.1) {
    actions.push({
      action: 'Reduce Exposure',
      urgency: weightedBeta > 1.3 ? 'critical' : 'high',
      riskReduction: Math.round((weightedBeta - 1) * 40),
      expectedImprovement: Math.round((weightedBeta - 1) * 25),
      detail: `Portfolio beta (${weightedBeta.toFixed(2)}) is high. Consider reducing high-beta positions.`,
    });
  }

  if (hasBanking || hasRealty) {
    actions.push({
      action: 'Hedge',
      urgency: sim.expectedLossPercent > 25 ? 'critical' : 'high',
      riskReduction: 25,
      expectedImprovement: 18,
      detail: `${hasBanking ? 'Banking' : ''}${hasBanking && hasRealty ? ' and ' : ''}${hasRealty ? 'Realty' : ''} exposure high. Use put options or inverse ETFs.`,
    });
  }

  actions.push({
    action: 'Rotate Sectors',
    urgency: sim.expectedLossPercent > 20 ? 'high' : 'medium',
    riskReduction: 30,
    expectedImprovement: 22,
    detail: 'Rotate from high-beta to defensive sectors (FMCG, Pharma, Utilities).',
  });

  if (sim.expectedLossPercent > 15) {
    actions.push({
      action: 'Increase Cash',
      urgency: sim.expectedLossPercent > 30 ? 'critical' : 'high',
      riskReduction: 35,
      expectedImprovement: 20,
      detail: 'Raise cash allocation to 20-30% to reduce drawdown impact.',
    });
  }

  if (weightedBeta > 0.9) {
    actions.push({
      action: 'Buy Defensive Sectors',
      urgency: 'medium',
      riskReduction: 20,
      expectedImprovement: 15,
      detail: 'Add FMCG, Pharma, and Utilities for portfolio stability.',
    });
  }

  actions.push({
    action: 'Add Gold ETF',
    urgency: 'medium',
    riskReduction: 15,
    expectedImprovement: 12,
    detail: 'Gold historically hedges against market crashes and currency risk.',
  });

  return actions;
}

function computeSurvivalScore(holdings: Holding[], sim: SimulationResult): SurvivalScoreData {
  const sectorExp = getSectorExposure(holdings);
  const numSectors = Object.keys(sectorExp).length;
  const weightedBeta = holdings.reduce((s, h) => s + (SECTOR_BETAS[h.sector] ?? 1) * h.weight, 0);
  const weightedVol = holdings.reduce((s, h) => s + (SECTOR_VOLATILITIES[h.sector] ?? 0.25) * h.weight, 0);
  const topHoldingWeight = Math.max(...holdings.map(h => h.weight));
  const hhi = Object.values(sectorExp).reduce((s, w) => s + w * w, 0);

  const diversification = Math.min(100, Math.round(numSectors * 12 + holdings.length * 5));
  const liquidity = Math.min(100, Math.round(80 - weightedVol * 50));
  const beta_score = Math.min(100, Math.round(Math.max(0, 100 - (weightedBeta - 0.7) * 100)));
  const volatility = Math.min(100, Math.round(Math.max(0, 100 - weightedVol * 150)));
  const concentration = Math.min(100, Math.round(Math.max(0, 100 - topHoldingWeight * 100 * 2)));
  const sectorRisk = Math.min(100, Math.round(100 - hhi * 100));
  const correlationRisk = Math.min(100, Math.round(70 - (numSectors < 3 ? 30 : 0) + (numSectors > 5 ? 20 : 0)));
  const drawdownHistory = Math.min(100, Math.round(Math.max(0, 100 - sim.estimatedDrawdown * 1.5)));

  const total = (diversification + liquidity + beta_score + volatility + concentration + sectorRisk + correlationRisk + drawdownHistory) / 8;

  let level: SurvivalScoreData['level'] = 'Critical';
  if (total >= 80) level = 'Fortress';
  else if (total >= 60) level = 'Stable';
  else if (total >= 40) level = 'Vulnerable';

  return {
    score: Math.round(total),
    level,
    factors: {
      diversification, liquidity, beta: beta_score, volatility,
      concentration, sectorRisk, correlationRisk, drawdownHistory,
    },
  };
}

function computeBlackSwan(holdings: Holding[]): BlackSwanData {
  const sectorExp = getSectorExposure(holdings);
  const totalValue = holdings.reduce((s, h) => s + h.ltp * h.quantity, 0);

  const concentrationBubbles = Object.entries(sectorExp)
    .filter(([, w]) => w > 0.3)
    .map(([sector, weight]) => ({
      sector,
      severity: Math.round(weight * 100),
      impact: `${sector} at ${(weight * 100).toFixed(0)}% — extreme concentration risk`,
    }));

  const sectorDependency = Object.entries(sectorExp).map(([sector, weight]) => ({
    sector,
    dependency: Math.round(weight * 100),
    risk: weight > 0.25 ? 'High dependency — sector shock would devastate portfolio' : 'Moderate',
  }));

  const betaMap: Record<string, number> = { IT: 1.15, Banking: 1.25, FMCG: 0.65, Pharma: 0.75, Energy: 1.05, Auto: 1.10, Realty: 1.40, PSU: 1.00, Telecom: 1.20, Metal: 1.30, Media: 1.10, Utilities: 0.55, Insurance: 0.85, Consumer: 0.70, Chemicals: 0.90 };
  const overvaluedSectors = Object.entries(sectorExp)
    .filter(([s]) => (betaMap[s] ?? 1) > 1.2)
    .map(([sector]) => ({
      sector,
      overvaluation: Math.round((betaMap[sector] ?? 1) * 50),
      warning: `${sector} has high beta (${(betaMap[sector] ?? 1).toFixed(2)}) — vulnerable to correction`,
    }));

  const exportDep: Record<string, number> = { IT: 0.7, Pharma: 0.5, Auto: 0.3, Metal: 0.4, Chemicals: 0.35, Telecom: 0.2, FMCG: 0.1, Energy: 0.3, Banking: 0.05, Realty: 0.02, Media: 0.15, PSU: 0.1, Utilities: 0.05, Insurance: 0.1, Consumer: 0.15 };
  const exportDependency = Object.entries(sectorExp)
    .filter(([s]) => (exportDep[s] ?? 0) > 0.3)
    .map(([sector, weight]) => ({
      sector,
      exportExposure: Math.round((exportDep[sector] ?? 0) * 100),
      risk: `${Math.round((exportDep[sector] ?? 0) * 100)}% revenue from exports — global demand risk`,
    }));

  const leverageExp: Record<string, number> = { Banking: 0.8, Realty: 0.7, Auto: 0.5, Metal: 0.5, Telecom: 0.6, Energy: 0.4, IT: 0.2, FMCG: 0.3, Pharma: 0.25, Media: 0.4, PSU: 0.5, Utilities: 0.5, Insurance: 0.3, Consumer: 0.3, Chemicals: 0.4 };
  const leverageExposure = Object.entries(sectorExp)
    .filter(([s]) => (leverageExp[s] ?? 0) > 0.5)
    .map(([sector, weight]) => ({
      sector,
      leverage: Math.round((leverageExp[sector] ?? 0) * 100),
      risk: `${sector} has ${Math.round((leverageExp[sector] ?? 0) * 100)}% leverage — debt default risk`,
    }));

  const geoMap: Record<string, number> = { Energy: 0.8, IT: 0.4, Metal: 0.6, Auto: 0.3, Banking: 0.2, Realty: 0.1, FMCG: 0.15, Pharma: 0.25, Telecom: 0.3, Media: 0.2, PSU: 0.3, Utilities: 0.1, Insurance: 0.15, Consumer: 0.15, Chemicals: 0.35 };
  const geopoliticalSensitivity = Object.entries(sectorExp)
    .filter(([s]) => (geoMap[s] ?? 0) > 0.3)
    .map(([sector, weight]) => ({
      sector,
      sensitivity: Math.round((geoMap[sector] ?? 0) * 100),
      risk: `${sector} highly sensitive to geopolitical events`,
    }));

  const allFlags = concentrationBubbles.length + overvaluedSectors.length + exportDependency.length + leverageExposure.length + geopoliticalSensitivity.length;
  let warningSeverity: BlackSwanData['warningSeverity'] = 'low';
  if (allFlags > 8) warningSeverity = 'critical';
  else if (allFlags > 5) warningSeverity = 'high';
  else if (allFlags > 3) warningSeverity = 'medium';

  const impactedHoldings = holdings
    .filter(h => (SECTOR_BETAS[h.sector] ?? 1) > 1.2 || (sectorExp[h.sector] ?? 0) > 0.3)
    .map(h => h.symbol);

  const confidenceScore = Math.round(Math.max(40, Math.min(95, 80 - allFlags * 3)));

  return {
    concentrationBubbles,
    sectorDependency,
    overvaluedSectors,
    exportDependency,
    leverageExposure,
    geopoliticalSensitivity,
    warningSeverity,
    impactedHoldings,
    confidenceScore,
  };
}

function computeSectorShocks(holdings: Holding[]): SectorShockData[] {
  const sectors = [...new Set(holdings.map(h => h.sector))];
  return sectors.map(sector => ({
    sector,
    recessionSurvival: Math.round(Math.max(10, Math.min(100, 100 - (SECTOR_BETAS[sector] ?? 1) * 40 - (SECTOR_VOLATILITIES[sector] ?? 0.25) * 50))),
    inflationSensitivity: Math.round(Math.max(10, Math.min(100, (SECTOR_BETAS[sector] ?? 1) * 30 + (SECTOR_VOLATILITIES[sector] ?? 0.25) * 60))),
    crashVulnerability: Math.round(Math.max(10, Math.min(100, (SECTOR_BETAS[sector] ?? 1) * 50 + (SECTOR_VOLATILITIES[sector] ?? 0.25) * 40))),
    recoveryStrength: Math.round(Math.max(10, Math.min(100, 100 - (SECTOR_BETAS[sector] ?? 1) * 25 + (SECTOR_VOLATILITIES[sector] ?? 0.25) * 20))),
  }));
}

function computeHistoricalReplays(holdings: Holding[]): HistoricalReplay[] {
  const events = [
    { event: '2008 Financial Crisis', year: 2008, crash: HISTORICAL_CRASHES['2008 Financial Crisis'] },
    { event: 'COVID-19 Crash', year: 2020, crash: HISTORICAL_CRASHES['COVID Crash'] },
    { event: 'Dot-com Bubble Burst', year: 2000, crash: { drawdown: -50, duration: 24, recovery: 96, sectors: { ...HISTORICAL_CRASHES['Tech Sector Collapse'].sectors, IT: -70, Telecom: -65, Media: -55 } } },
    { event: '2022 Inflation Crash', year: 2022, crash: { drawdown: -28, duration: 8, recovery: 20, sectors: { Banking: -35, Realty: -40, IT: -30, FMCG: -10, Pharma: -12, Energy: -20, Auto: -22, Metal: -25, Telecom: -25, Media: -22, PSU: -18, Utilities: -8, Consumer: -10, Insurance: -15, Chemicals: -18 } } },
  ];

  return events.map(ev => {
    const weightedHit = holdings.reduce((s, h) => {
      const sectorHit = ev.crash.sectors[h.sector] ?? ev.crash.drawdown;
      return s + Math.abs(sectorHit) * h.weight;
    }, 0);
    const drawdown = Math.round(weightedHit * 10) / 10;
    const peakDamage = Math.round(weightedHit * 1.1 * 10) / 10;
    const volatilityFactor = holdings.reduce((s, h) => s + (SECTOR_VOLATILITIES[h.sector] ?? 0.25) * h.weight, 0);

    const monthsPerPoint = Math.max(1, Math.round(ev.crash.recovery / 12));
    const timelineData = Array.from({ length: 12 }, (_, i) => ({
      month: (i + 1) * monthsPerPoint,
      value: Math.round(Math.max(-100, -drawdown * (1 - Math.exp(-i / 4))) + (i > 4 ? drawdown * 0.3 * Math.sin((i - 4) / 8) : 0)),
    }));

    return {
      event: ev.event,
      year: ev.year,
      drawdown,
      recoveryTimeline: ev.crash.recovery,
      peakDamage,
      recoveryDate: new Date(ev.year + ev.crash.recovery / 12, 0, 1).toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
      timelineData,
    };
  });
}

function computeMarketStress(): MarketStressData {
  const regionBase = 12 + Math.random() * 8;
  return {
    vixEquivalent: Math.round(regionBase * 10) / 10,
    volatility: Math.round((15 + Math.random() * 10) * 10) / 10,
    bondYields: Math.round((6.5 + Math.random() * 1.5) * 10) / 10,
    liquidity: Math.round((50 + Math.random() * 30) * 10) / 10,
    inflation: Math.round((4.5 + Math.random() * 2) * 10) / 10,
    indexMomentum: Math.round((-5 + Math.random() * 15) * 10) / 10,
    panicProbability: Math.round((10 + Math.random() * 25) * 10) / 10,
    crashProbability: Math.round((5 + Math.random() * 15) * 10) / 10,
    fearLevel: 'Neutral' as const,
    marketStressLevel: 'Normal' as const,
  };
}

function computeWeakness(holdings: Holding[]): WeaknessData {
  const sectorExp = getSectorExposure(holdings);
  const weightedBeta = holdings.reduce((s, h) => s + (SECTOR_BETAS[h.sector] ?? 1) * h.weight, 0);
  const weightedVol = holdings.reduce((s, h) => s + (SECTOR_VOLATILITIES[h.sector] ?? 0.25) * h.weight, 0);
  const topWeight = Math.max(...holdings.map(h => h.weight));
  const numSectors = Object.keys(sectorExp).length;

  const overconcentration = {
    detected: topWeight > 0.25,
    detail: topWeight > 0.25
      ? `Top holding is ${(topWeight * 100).toFixed(0)}% of portfolio — above 25% threshold`
      : 'No single holding exceeds 25%',
    severity: topWeight > 0.4 ? 'high' : topWeight > 0.25 ? 'medium' : 'low',
  };

  const highBeta = {
    detected: weightedBeta > 1.1,
    detail: weightedBeta > 1.1
      ? `Portfolio beta ${weightedBeta.toFixed(2)} is above 1.1 — amplified market sensitivity`
      : `Portfolio beta ${weightedBeta.toFixed(2)} is within acceptable range`,
    severity: weightedBeta > 1.3 ? 'high' : weightedBeta > 1.1 ? 'medium' : 'low',
  };

  const lowLiquidity = {
    detected: weightedVol > 0.3,
    detail: weightedVol > 0.3
      ? 'High weighted volatility indicates potential liquidity stress'
      : 'Portfolio volatility is manageable',
    severity: weightedVol > 0.35 ? 'high' : weightedVol > 0.3 ? 'medium' : 'low',
  };

  const correlatedHoldings = {
    detected: numSectors < 3,
    detail: numSectors < 3
      ? `Only ${numSectors} sectors — high correlation risk during downturns`
      : `${numSectors} sectors provide adequate diversification`,
    severity: numSectors < 2 ? 'high' : numSectors < 3 ? 'medium' : 'low',
  };

  const unstableSectors = {
    detected: Object.keys(sectorExp).some(s => SECTOR_BETAS[s] != null && SECTOR_BETAS[s] > 1.2),
    detail: Object.keys(sectorExp).filter(s => (SECTOR_BETAS[s] ?? 1) > 1.2).length > 0
      ? `High-beta sectors: ${Object.keys(sectorExp).filter(s => (SECTOR_BETAS[s] ?? 1) > 1.2).join(', ')}`
      : 'No unstable high-beta sectors detected',
    severity: Object.keys(sectorExp).filter(s => (SECTOR_BETAS[s] ?? 1) > 1.3).length > 0 ? 'high' : 'medium',
  };

  const insights: string[] = [];
  if (overconcentration.detected) insights.push(`Reduce ${Object.entries(sectorExp).sort((a, b) => b[1] - a[1])[0][0]} concentration`);
  if (highBeta.detected) insights.push(`Consider adding low-beta stocks (beta < 0.8) to reduce portfolio volatility`);
  if (correlatedHoldings.detected) insights.push(`Diversify across more sectors — target 5+ sectors`);
  if (unstableSectors.detected) insights.push(`Review high-beta sector positions for risk-adjusted returns`);

  return { overconcentration, highBeta, lowLiquidity, correlatedHoldings, unstableSectors, insights };
}

function computeCrisisTimeline(holdings: Holding[], sim: SimulationResult): CrisisTimelineData {
  const baseValue = sim.portfolioBefore;
  const afterValue = sim.portfolioAfter;
  const totalLossPercent = sim.expectedLossPercent;
  const monthlyRecoveryRate = totalLossPercent / sim.recoveryTime;

  const day1Val = baseValue * (1 - totalLossPercent / 100 * 0.6);
  const week1Val = baseValue * (1 - totalLossPercent / 100 * 0.85);
  const month1Val = afterValue;
  const month3Val = afterValue * (1 + monthlyRecoveryRate / 100 * 2);
  const month6Val = afterValue * (1 + monthlyRecoveryRate / 100 * 5);

  return {
    day1: { portfolioValue: Math.round(day1Val), recovery: 0, volatility: Math.round(sim.estimatedDrawdown * 1.5 * 10) / 10, damageStabilization: 0 },
    week1: { portfolioValue: Math.round(week1Val), recovery: 5, volatility: Math.round(sim.estimatedDrawdown * 1.2 * 10) / 10, damageStabilization: 15 },
    month1: { portfolioValue: Math.round(month1Val), recovery: 15, volatility: Math.round(sim.estimatedDrawdown * 10) / 10, damageStabilization: 35 },
    month3: { portfolioValue: Math.round(month3Val), recovery: 40, volatility: Math.round(sim.estimatedDrawdown * 0.6 * 10) / 10, damageStabilization: 65 },
    month6: { portfolioValue: Math.round(month6Val), recovery: 65, volatility: Math.round(sim.estimatedDrawdown * 0.3 * 10) / 10, damageStabilization: 85 },
    timelineChart: [
      { label: 'Day 1', value: Math.round(day1Val), recovery: 0 },
      { label: 'Week 1', value: Math.round(week1Val), recovery: 5 },
      { label: 'Month 1', value: Math.round(month1Val), recovery: 15 },
      { label: 'Month 3', value: Math.round(month3Val), recovery: 40 },
      { label: 'Month 6', value: Math.round(month6Val), recovery: 65 },
    ],
  };
}

function computeDefensiveRotation(): DefensiveAsset[] {
  return [
    { name: 'Gold ETF', symbol: 'GOLDBEES', expectedResilience: 85, hedgeEfficiency: 78, rotationProbability: 72 },
    { name: 'FMCG Stocks', symbol: 'NESTLE', expectedResilience: 75, hedgeEfficiency: 65, rotationProbability: 68 },
    { name: 'Pharma Stocks', symbol: 'SUNPHARMA', expectedResilience: 70, hedgeEfficiency: 60, rotationProbability: 55 },
    { name: 'Utilities', symbol: 'NTPC', expectedResilience: 80, hedgeEfficiency: 70, rotationProbability: 60 },
    { name: 'Government Bonds', symbol: 'G-SEC', expectedResilience: 90, hedgeEfficiency: 85, rotationProbability: 45 },
    { name: 'Cash', symbol: 'CASH', expectedResilience: 95, hedgeEfficiency: 90, rotationProbability: 35 },
  ];
}

function computeCorrelation(holdings: Holding[]): CorrelationData {
  const pairs: { a: string; b: string; correlation: number; sectorA: string; sectorB: string }[] = [];
  const sectorCorrelations: Record<string, Record<string, number>> = {
    IT: { Banking: 0.55, FMCG: 0.35, Pharma: 0.40, Energy: 0.50, Auto: 0.55, Realty: 0.50, Telecom: 0.75, Metal: 0.45, Media: 0.65, PSU: 0.50, Utilities: 0.30, Insurance: 0.45 },
    Banking: { IT: 0.55, FMCG: 0.45, Pharma: 0.40, Energy: 0.55, Auto: 0.60, Realty: 0.70, Telecom: 0.50, Metal: 0.55, Media: 0.45, PSU: 0.65, Utilities: 0.40, Insurance: 0.75 },
    FMCG: { IT: 0.35, Banking: 0.45, Pharma: 0.55, Energy: 0.40, Auto: 0.45, Realty: 0.30, Telecom: 0.30, Metal: 0.35, Media: 0.35, PSU: 0.40, Utilities: 0.50, Insurance: 0.40 },
    Pharma: { IT: 0.40, Banking: 0.40, FMCG: 0.55, Energy: 0.35, Auto: 0.40, Realty: 0.30, Telecom: 0.35, Metal: 0.35, Media: 0.30, PSU: 0.35, Utilities: 0.40, Insurance: 0.35 },
    Energy: { IT: 0.50, Banking: 0.55, FMCG: 0.40, Pharma: 0.35, Auto: 0.55, Realty: 0.45, Telecom: 0.45, Metal: 0.60, Media: 0.40, PSU: 0.70, Utilities: 0.45, Insurance: 0.50 },
    Auto: { IT: 0.55, Banking: 0.60, FMCG: 0.45, Pharma: 0.40, Energy: 0.55, Realty: 0.50, Telecom: 0.45, Metal: 0.60, Media: 0.40, PSU: 0.50, Utilities: 0.35, Insurance: 0.50 },
    Realty: { IT: 0.50, Banking: 0.70, FMCG: 0.30, Pharma: 0.30, Energy: 0.45, Auto: 0.50, Telecom: 0.40, Metal: 0.45, Media: 0.35, PSU: 0.40, Utilities: 0.30, Insurance: 0.45 },
    Telecom: { IT: 0.75, Banking: 0.50, FMCG: 0.30, Pharma: 0.35, Energy: 0.45, Auto: 0.45, Realty: 0.40, Metal: 0.40, Media: 0.55, PSU: 0.45, Utilities: 0.30, Insurance: 0.40 },
    Metal: { IT: 0.45, Banking: 0.55, FMCG: 0.35, Pharma: 0.35, Energy: 0.60, Auto: 0.60, Realty: 0.45, Telecom: 0.40, Media: 0.35, PSU: 0.55, Utilities: 0.35, Insurance: 0.45 },
  };

  for (let i = 0; i < holdings.length; i++) {
    for (let j = i + 1; j < holdings.length; j++) {
      const a = holdings[i];
      const b = holdings[j];
      const baseCorr = sectorCorrelations[a.sector]?.[b.sector]
        ?? sectorCorrelations[b.sector]?.[a.sector]
        ?? (a.sector === b.sector ? 0.7 : 0.4);
      const corr = Math.round((baseCorr + (Math.random() - 0.5) * 0.1) * 100) / 100;
      pairs.push({ a: a.symbol, b: b.symbol, correlation: Math.max(-1, Math.min(1, corr)), sectorA: a.sector, sectorB: b.sector });
    }
  }

  const sectorDependency: { sector: string; dependencies: string[]; strength: number }[] = [];
  const sectors = [...new Set(holdings.map(h => h.sector))];
  sectors.forEach(s => {
    const deps = Object.entries(sectorCorrelations[s] ?? {})
      .filter(([, v]) => v > 0.5)
      .map(([k]) => k)
      .filter(d => sectors.includes(d));
    if (deps.length > 0) {
      sectorDependency.push({
        sector: s,
        dependencies: deps,
        strength: Math.round(deps.length / sectors.length * 100),
      });
    }
  });

  const numSectors = sectors.length;
  const diversificationScore = Math.round(Math.min(100, numSectors * 15 + Math.max(0, 50 - pairs.filter(p => Math.abs(p.correlation) > 0.7).length * 10)));

  const nodes = holdings.map(h => ({ id: h.symbol, sector: h.sector, value: Math.round(h.weight * 100) }));
  const links = pairs.map(p => ({ source: p.a, target: p.b, value: Math.round(Math.abs(p.correlation) * 100) }));

  return { pairs, diversificationScore, sectorDependency, networkData: { nodes, links } };
}

function computeHedgeSimulation(holdings: Holding[], baseResult: SimulationResult, hedgeAllocation: number = 10): HedgeSimulation {
  const hedgeBenefit = hedgeAllocation / 100 * 0.4;
  return {
    assetName: 'Gold ETF (GOLDBEES)',
    allocation: hedgeAllocation,
    reducedDrawdown: Math.round(baseResult.estimatedDrawdown * (1 - hedgeBenefit) * 10) / 10,
    improvedSurvivalScore: Math.round(Math.min(100, baseResult.survivalProbability + hedgeBenefit * 30)),
    lowerVolatility: Math.round(baseResult.estimatedDrawdown * (1 - hedgeBenefit * 0.8) * 10) / 10,
    improvedRecovery: Math.round(baseResult.recoveryTime * (1 - hedgeBenefit * 0.5)),
    beforeAfter: [
      { metric: 'Expected Drawdown', before: baseResult.estimatedDrawdown, after: Math.round(baseResult.estimatedDrawdown * (1 - hedgeBenefit) * 10) / 10, unit: '%' },
      { metric: 'Survival Score', before: baseResult.survivalProbability, after: Math.round(Math.min(100, baseResult.survivalProbability + hedgeBenefit * 30)), unit: '/100' },
      { metric: 'Portfolio Volatility', before: baseResult.estimatedDrawdown, after: Math.round(baseResult.estimatedDrawdown * (1 - hedgeBenefit * 0.8) * 10) / 10, unit: '%' },
      { metric: 'Recovery Time', before: baseResult.recoveryTime, after: Math.round(baseResult.recoveryTime * (1 - hedgeBenefit * 0.5)), unit: 'months' },
    ],
  };
}

function computePanicIndicator(): PanicIndicatorData {
  return {
    fiiSelling: Math.round(500 + Math.random() * 1500),
    unusualOptionsActivity: Math.round(20 + Math.random() * 40),
    volumeSpikes: Math.round(10 + Math.random() * 25),
    marketFear: Math.round(30 + Math.random() * 30),
    panicScore: Math.round(20 + Math.random() * 30),
    institutionalSentiment: 'Neutral' as const,
    liquidityStress: Math.round(30 + Math.random() * 25),
  };
}

function computeFinalAction(sim: SimulationResult, survival: SurvivalScoreData): FinalAction {
  const compositeScore = (sim.survivalProbability * 0.3 + survival.score * 0.4 + (100 - sim.expectedLossPercent) * 0.15 + sim.defensiveRating * 0.15);
  let action: FinalAction['action'];
  let message: string;

  if (compositeScore >= 80) {
    action = 'SAFE';
    message = 'Your portfolio demonstrates strong resilience. Current positioning is well-defended against market shocks. Maintain defensive allocation.';
  } else if (compositeScore >= 65) {
    action = 'DEFEND';
    message = 'Moderate vulnerabilities detected. Strengthen defensive positioning by increasing cash and adding hedge instruments.';
  } else if (compositeScore >= 50) {
    action = 'REDUCE RISK';
    message = 'Significant risk exposure identified. Reduce high-beta positions, increase diversification, and implement hedging strategies immediately.';
  } else if (compositeScore >= 35) {
    action = 'HEDGE NOW';
    message = 'Critical risk levels detected. Portfolio is highly exposed to market downturn. Deploy put options, increase cash to 30%, and rotate to defensive sectors.';
  } else {
    action = 'HIGH ALERT';
    message = 'Portfolio at extreme risk. Immediate action required: exit high-risk positions, maximize cash allocation, and deploy comprehensive hedging strategy.';
  }

  const colorMap: Record<string, string> = { SAFE: '#00FF9C', DEFEND: '#00E5FF', 'REDUCE RISK': '#FFC857', 'HEDGE NOW': '#FF8C00', 'HIGH ALERT': '#FF4D4D' };

  return {
    action,
    color: colorMap[action],
    bgColor: `${colorMap[action]}15`,
    message,
    score: Math.round(compositeScore),
  };
}

export function computeFullStressTest(holdings: Holding[], scenario: CrashScenario, severity: number, duration: number): StressTestResult {
  const computedHoldings = computeWeights(holdings);
  const totalValue = computedHoldings.reduce((s, h) => s + h.ltp * h.quantity, 0);
  const totalInvested = computedHoldings.reduce((s, h) => s + h.avgPrice * h.quantity, 0);

  const portfolio: PortfolioSummary = {
    totalValue,
    totalInvested,
    totalPnL: totalValue - totalInvested,
    holdings: computedHoldings,
    sectorExposure: getSectorExposure(computedHoldings),
  };

  const simulation = simulateDamage(computedHoldings, scenario.name, severity, duration);
  const recovery = computeRecovery(computedHoldings, simulation);
  const defenseActions = computeDefenseActions(computedHoldings, simulation);
  const survivalScore = computeSurvivalScore(computedHoldings, simulation);
  const blackSwan = computeBlackSwan(computedHoldings);
  const sectorShocks = computeSectorShocks(computedHoldings);
  const historicalReplays = computeHistoricalReplays(computedHoldings);
  const marketStress = computeMarketStress();
  const weakness = computeWeakness(computedHoldings);
  const crisisTimeline = computeCrisisTimeline(computedHoldings, simulation);
  const defensiveAssets = computeDefensiveRotation();
  const correlation = computeCorrelation(computedHoldings);
  const hedgeSimulation = computeHedgeSimulation(computedHoldings, simulation, 10);
  const panicIndicator = computePanicIndicator();
  const finalAction = computeFinalAction(simulation, survivalScore);

  return {
    portfolio, simulation, recovery, defenseActions, survivalScore,
    blackSwan, sectorShocks, historicalReplays, marketStress, weakness,
    crisisTimeline, defensiveAssets, correlation, hedgeSimulation,
    panicIndicator, finalAction,
  };
}

async function tryLoadFromAPI(userId: number): Promise<Holding[]> {
  try {
    const { getUserPortfolio } = await import('./portfolio');
    const data = await getUserPortfolio(userId);
    if (data?.holdings && data.holdings.length > 0) {
      const { analyzePortfolio } = await import('./portfolio');
      let analysis = data.analysis;
      if (!analysis && userId) {
        try { analysis = await analyzePortfolio(userId); } catch { /* ignore */ }
      }
      return data.holdings.map(h => {
        const price = h.avg_price || 100;
        return {
          symbol: h.symbol,
          name: h.symbol,
          sector: h.sector || 'Others',
          quantity: h.quantity,
          avgPrice: h.avg_price,
          ltp: price,
          change: 0,
          weight: 0,
        };
      });
    }
  } catch { /* fall through to sample data */ }
  return [];
}

export async function loadPortfolioData(userId: number): Promise<Holding[]> {
  const apiData = await tryLoadFromAPI(userId);
  if (apiData.length > 0) return apiData;
  return SAMPLE_HOLDINGS;
}

export function getSectorColor(sector: string): string {
  const colors: Record<string, string> = {
    IT: '#818CF8', Banking: '#F59E0B', FMCG: '#10B981', Pharma: '#8B5CF6',
    Energy: '#EF4444', Auto: '#3B82F6', Realty: '#F97316', PSU: '#06B6D4',
    Telecom: '#EC4899', Metal: '#6B7280', Media: '#14B8A6', Utilities: '#22D3EE',
    Insurance: '#A78BFA', Consumer: '#34D399', Chemicals: '#F472B6',
    Others: '#64748B',
  };
  return colors[sector] ?? '#64748B';
}
