/**
 * Chart Explanation Engine
 *
 * Generates dynamic, data-driven explanations for any chart type.
 * Deterministic fallback when AI is unavailable.
 * No hardcoded scores, no placeholder text, no hallucinated insights.
 */

import type { GoalOverview } from "@/types/goals";
import type { RiskAnalysis } from "@/types/risk";
import type { PortfolioTrustAnalysis } from "@/types/trust";

// ═══════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════

export type ChartType =
  | "line"
  | "area"
  | "bar"
  | "pie"
  | "donut"
  | "stacked-bar"
  | "radar"
  | "heatmap"
  | "scatter"
  | "gauge"
  | "progress-ring"
  | "goal-projection"
  | "risk-chart"
  | "sentiment-chart"
  | "sector-chart"
  | "allocation-chart"
  | "volatility-chart"
  | "momentum-chart"
  | "volume-chart"
  | "trust-score-chart"
  | "ai-confidence-chart"
  | "prediction-chart"
  | "stress-test-chart";

export interface ChartMetadata {
  title: string;
  type: ChartType;
  symbol?: string;
  metricName?: string;
  currentValue?: number;
  previousValue?: number;
  minValue?: number;
  maxValue?: number;
  targetValue?: number;
  totalValue?: number;
  dataPoints?: number;
  labels?: string[];
  values?: number[];
  colors?: string[];
  series?: { name: string; values: number[]; color?: string }[];
  /** For pie/donut: share of each slice */
  percentages?: number[];
  /** For heatmap: risk/return per cell */
  heatRows?: { label: string; cells: { label: string; value: number }[] }[];
}

export interface PortfolioContext {
  holdings?: { symbol: string; company_name?: string; sector?: string; weight: number; current_value?: number; profit_loss?: number }[];
  totalValue?: number;
  totalInvested?: number;
  riskScore?: number;
  healthScore?: number;
  diversificationScore?: number;
  crashSurvivalScore?: number;
  goalReadinessScore?: number;
  financialFreedomScore?: number;
  portfolioGrade?: string;
  goals?: GoalOverview | null;
  risk?: Partial<RiskAnalysis> | null;
  trustScore?: number;
  topSectors?: { name: string; weight: number }[];
  topHolding?: { symbol: string; weight: number };
}

export interface ChartExplanation {
  title: string;
  whatIsIt: string;
  whyImportant: string;
  interpretation: string;
  currentAnalysis: string;
  beginnerExplanation: string;
  advancedExplanation: string;
  portfolioImpact: string;
  riskImpact: string;
  recommendation: string;
  confidence: "Low" | "Moderate" | "High";
  confidenceReason: string;
}

// ═══════════════════════════════════════════
// DETERMINISTIC EXPLANATION GENERATOR
// ═══════════════════════════════════════════

function safe(v: number | undefined | null, fallback = 0): number {
  return v != null && !isNaN(v) ? v : fallback;
}

function formatPct(v: number): string {
  return `${Math.round(v)}%`;
}

function formatInr(v: number): string {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(1)}K`;
  return `₹${v.toFixed(0)}`;
}

function describeTrend(current: number, previous: number, upLabel = "rising", downLabel = "falling", neutralLabel = "stable"): string {
  if (previous === 0) return neutralLabel;
  const diff = ((current - previous) / previous) * 100;
  if (diff > 2) return upLabel;
  if (diff < -2) return downLabel;
  return neutralLabel;
}

function scoreLabel(v: number): string {
  if (v >= 80) return "excellent";
  if (v >= 60) return "good";
  if (v >= 40) return "moderate";
  if (v >= 20) return "low";
  return "critical";
}

function scoreColor(v: number): string {
  if (v >= 80) return "var(--success)";
  if (v >= 60) return "var(--primary)";
  if (v >= 40) return "var(--warning)";
  return "var(--danger)";
}

// ═══════════════════════════════════════════
// MAIN GENERATOR
// ═══════════════════════════════════════════

export function generateChartExplanation(
  chart: ChartMetadata,
  portfolio: PortfolioContext
): ChartExplanation {
  const cv = safe(chart.currentValue);
  const pv = safe(chart.previousValue);
  const target = safe(chart.targetValue);
  const total = safe(chart.totalValue);

  // Common helpers
  const topHolding = portfolio.topHolding;
  const topSectors = portfolio.topSectors || [];
  const holdingsCount = portfolio.holdings?.length || 0;
  const riskScore = safe(portfolio.riskScore);
  const healthScore = safe(portfolio.healthScore);
  const trustScore = safe(portfolio.trustScore);
  const diversificationScore = safe(portfolio.diversificationScore);

  // Build explanation based on chart type
  switch (chart.type) {
    // ═══════════════════════════════════════
    // SECTOR / ALLOCATION (PIE / DONUT)
    // ═══════════════════════════════════════
    case "allocation-chart":
    case "sector-chart":
    case "pie":
    case "donut": {
      const topSector = chart.labels?.[0] || "your largest sector";
      const topPct = chart.percentages?.[0] ?? 0;
      const sectorCount = chart.labels?.length || 0;

      return {
        title: `Sector Allocation Overview`,
        whatIsIt: `This ${chart.type === "allocation-chart" ? "portfolio allocation" : "sector distribution"} chart shows how your investments are distributed across different sectors or asset classes. Each slice represents the proportion of your portfolio allocated to that category.`,
        whyImportant: `Sector allocation is a primary driver of portfolio risk and return. A well-diversified portfolio across uncorrelated sectors can reduce volatility while maintaining growth potential. Concentrated allocation in one sector exposes you to sector-specific risks.`,
        interpretation: `Your portfolio spans ${sectorCount} sectors. ${topSector} leads at ${formatPct(topPct)}. ${
          topPct > 40
            ? `This level of concentration in one sector is high — consider diversifying to reduce sector-specific risk.`
            : topPct > 25
              ? `This is a meaningful allocation but within reasonable bounds for a focused portfolio.`
              : `Your allocation appears well-balanced across sectors.`
        }`,
        currentAnalysis: `Currently, ${chart.labels?.slice(0, 3).join(", ") || "your sectors"} form your core allocation. ${
          topSectors.length > 0
            ? `Your top sectors by weight are ${topSectors.slice(0, 3).map(s => `${s.name} (${formatPct(s.weight)})`).join(", ")}.`
            : ""
        }`,
        beginnerExplanation: `Think of this like dividing your investment money into different baskets. Putting all your money in one sector (like only technology stocks) is risky because if that sector struggles, your whole portfolio suffers. Spreading across sectors helps protect you.`,
        advancedExplanation: `Sector concentration measured by HHI (Herfindahl-Hirschman Index) indicates diversification quality. A portfolio with <4 sectors shows significant concentration risk. Consider adding inverse-correlated sectors to improve the efficient frontier.`,
        portfolioImpact: topHolding
          ? `${topHolding.symbol} at ${formatPct(topHolding.weight)} weight significantly influences sector exposure. A drawdown in ${topHolding.symbol} could materially affect your portfolio.`
          : holdingsCount > 0
            ? `Your portfolio spans ${holdingsCount} holdings across ${sectorCount} sectors.`
            : "Insufficient portfolio data to assess impact.",
        riskImpact: topPct > 40
          ? `High concentration (${formatPct(topPct)} in one sector) increases portfolio risk. A 10% decline in this sector could reduce portfolio value by approximately ${(topPct * 0.1).toFixed(1)}%.`
          : `Your sector diversification helps mitigate sector-specific downturn risk.`,
        recommendation: topPct > 40
          ? `Consider rebalancing to reduce ${topSector} weight below 30% to improve diversification. Adding exposure to ${topSector === "IT" ? "Pharma and FMCG" : "IT and Banking"} sectors could balance risk.`
          : `Maintain your current allocation. Periodically rebalance (quarterly) to prevent drift.`,
        confidence: holdingsCount > 0 ? "High" : "Low",
        confidenceReason: holdingsCount > 0 ? "Based on actual portfolio holdings data" : "Insufficient holdings data for precise analysis",
      };
    }

    // ═══════════════════════════════════════
    // LINE / AREA CHARTS
    // ═══════════════════════════════════════
    case "line":
    case "area":
    case "volatility-chart":
    case "momentum-chart": {
      const trend = describeTrend(cv, pv, "showing an upward trend", "showing a downward trend", "relatively stable");
      const isVol = chart.type === "volatility-chart";
      const isMomentum = chart.type === "momentum-chart";

      return {
        title: `${chart.title} Analysis`,
        whatIsIt: isVol
          ? `This volatility chart tracks the magnitude of price fluctuations over time. Higher values indicate greater price instability and uncertainty in the market.`
          : isMomentum
            ? `This momentum chart measures the rate of change in price — how quickly and strongly a stock is moving in a given direction.`
            : `This chart plots price or value movements over time, showing the historical performance and trend direction.`,
        whyImportant: isVol
          ? `Volatility is a core measure of investment risk. High volatility means larger potential swings in portfolio value, which can impact your investment decisions and risk tolerance.`
          : isMomentum
            ? `Momentum helps identify the strength of a trend. Strong momentum can sustain price movements, while weakening momentum may signal a reversal.`
            : `Understanding price trends helps investors make informed decisions about entry, exit, and position sizing. Trend analysis is a foundation of technical and fundamental investing.`,
        interpretation: `The ${isVol ? "volatility" : "price"} is currently ${cv.toFixed(1)}${isVol ? "%" : ""}, ${trend} from ${pv.toFixed(1)}${pv ? " previously" : ""}. ${
          isVol
            ? cv > 40
              ? "This elevated level suggests increased market uncertainty."
              : cv > 20
                ? "This moderate level indicates normal market fluctuations."
                : "This low level suggests stable market conditions."
            : cv > pv
              ? "This upward movement suggests positive price momentum."
              : "This downward movement suggests negative price pressure."
        }`,
        currentAnalysis: `Over the observed period (${chart.dataPoints || "several"} data points), the ${isVol ? "volatility trend" : "price action"} shows ${trend}. ${
          chart.labels?.length
            ? `The range spans from ${safe(chart.minValue).toFixed(1)} to ${safe(chart.maxValue).toFixed(1)}.`
            : ""
        }`,
        beginnerExplanation: isVol
          ? `Think of volatility like a car's speed fluctuations. Low volatility is like a smooth highway drive — steady and predictable. High volatility is like a bumpy, winding road — lots of ups and downs that can feel uncomfortable.`
          : `This is like looking at a stock's report card over time. An upward sloping line means the investment is growing, while a downward line means it's losing value. The steeper the line, the faster the change.`,
        advancedExplanation: isVol
          ? `Volatility clustering (periods of high vol followed by high vol) suggests regime-dependent risk. Consider GARCH modeling for forward-looking vol estimates. Current vol at ${cv.toFixed(1)}% ${
              cv > 30 ? "exceeds the typical threshold for defensive positioning." : "suggests normal market conditions."
            }`
          : `Price trend strength can be measured via ADX. Consider the relationship between volume and price movement for confirmation. Divergence between price and volume may signal trend weakness.`,
        portfolioImpact: topHolding
          ? `${topHolding.symbol} is your largest holding at ${formatPct(topHolding.weight)} weight. Its ${isVol ? "volatility" : "price movement"} directly impacts your portfolio value.`
          : `Your portfolio value moves with these price changes.`,
        riskImpact: isVol
          ? cv > 30
            ? `Elevated volatility suggests increased portfolio risk. Consider reducing position sizes or adding hedges.`
            : `Current volatility levels are manageable for most portfolio strategies.`
          : `Price trend changes can affect portfolio valuations. A sustained ${trend} trend may require portfolio rebalancing.`,
        recommendation: isVol
          ? cv > 30
            ? `Consider defensive positioning — reduce high-beta positions, increase cash allocation, or add hedging strategies.`
            : `Current conditions support normal portfolio operations. Monitor for volatility regime changes.`
          : `Monitor for trend continuation or reversal signals. Consider setting stop-losses at key support levels.`,
        confidence: chart.dataPoints && chart.dataPoints > 5 ? "High" : "Moderate",
        confidenceReason: chart.dataPoints && chart.dataPoints > 5
          ? `Based on ${chart.dataPoints} data points`
          : "Limited data points available",
      };
    }

    // ═══════════════════════════════════════
    // BAR CHARTS (SENTIMENT, VOLUME, etc.)
    // ═══════════════════════════════════════
    case "bar":
    case "sentiment-chart":
    case "volume-chart": {
      const isSentiment = chart.type === "sentiment-chart";
      const isVolume = chart.type === "volume-chart";
      const avgValue = chart.values?.length ? chart.values.reduce((a, b) => a + b, 0) / chart.values.length : 0;
      const maxValue = Math.max(...(chart.values || [0]));

      return {
        title: `${chart.title} Breakdown`,
        whatIsIt: isSentiment
          ? `This sentiment chart breaks down market perception across different sources — news, social media, analyst reports, and technical indicators. Scores range from -100 (bearish) to +100 (bullish).`
          : isVolume
            ? `This volume chart shows the number of shares traded over time. Volume indicates the level of investor interest and activity in a security.`
            : `This bar chart compares values across different categories, making it easy to see which items are highest or lowest.`,
        whyImportant: isSentiment
          ? `Sentiment analysis helps gauge market mood. Extreme sentiment often precedes trend reversals, while diverging sentiment signals can identify hidden opportunities or risks.`
          : isVolume
            ? `Volume confirms price trends — rising prices with increasing volume suggest strong conviction, while rising prices with declining volume may signal weakening momentum.`
            : `Comparing values across categories helps identify outliers, concentrations, and areas needing attention.`,
        interpretation: `The ${isSentiment ? "average sentiment" : "average value"} is ${avgValue.toFixed(1)}. ${
          isSentiment
            ? avgValue > 20
              ? "This indicates generally positive market perception."
              : avgValue > -20
                ? "This suggests neutral market sentiment."
                : "This indicates negative market sentiment."
            : `Values range from ${safe(chart.minValue).toFixed(1)} to ${safe(chart.maxValue).toFixed(1)}.`
        }${
          isVolume && chart.values?.length
            ? ` Volume spikes above ${(avgValue * 1.5).toFixed(1)} suggest unusual activity.`
            : ""
        }`,
        currentAnalysis: `Among ${chart.labels?.length || "all"} categories, the highest value is ${maxValue.toFixed(1)}${chart.labels?.length ? ` (${chart.labels[chart.values?.indexOf(maxValue) ?? 0] || "peak"})` : ""}. ${
          chart.labels?.length
            ? `The categories measured are: ${chart.labels.slice(0, 5).join(", ")}${chart.labels.length > 5 ? "..." : ""}.`
            : ""
        }`,
        beginnerExplanation: isSentiment
          ? `Think of sentiment like a mood ring for the market. Green (positive) means investors feel optimistic, red (negative) means they're worried. When everyone is extremely positive or negative, the market often reverses direction.`
          : isVolume
            ? `Volume is like the crowd at a stadium. Low volume means few people are trading — it's quiet. High volume means lots of activity — something important is happening. Big price moves on high volume are more significant than on low volume.`
            : `This chart lets you compare different items side by side, like comparing test scores across subjects. Taller bars mean higher values.`,
        advancedExplanation: isSentiment
          ? `Monitor sentiment divergence — if price is rising but sentiment is falling, it may indicate distribution. Multi-source sentiment (news, social, analyst) provides a more robust signal than any single source.`
          : isVolume
            ? `Volume-Weighted Average Price (VWAP) and On-Balance Volume (OBV) provide additional context. Volume profile analysis can identify high-activity price zones.`
            : `Consider the distribution shape — skewed distributions may indicate concentration risk.`,
        portfolioImpact: isSentiment && topHolding
          ? `Market sentiment toward ${topHolding.symbol} (${formatPct(topHolding.weight)} of portfolio) directly influences its valuation and your overall portfolio returns.`
          : isVolume && topHolding
            ? `Trading volume in ${topHolding.symbol} affects liquidity — your ability to adjust positions without significant price impact.`
            : `Category distribution affects portfolio balance and risk.`,
        riskImpact: isSentiment
          ? `Extreme sentiment readings (above 80 or below 20) historically precede trend reversals. Current readings suggest ${avgValue > 80 ? "potential over-optimism" : avgValue < 20 ? "potential pessimism" : "balanced sentiment"}.`
          : `Volume anomalies (spikes above 2x average) may signal information events or institutional activity.`,
        recommendation: isSentiment
          ? avgValue > 80
            ? "Consider taking partial profits. Market optimism may be overdone."
            : avgValue < 20
              ? "Oversold conditions may present buying opportunities for long-term investors."
              : "Maintain current strategy. Sentiment is balanced."
          : `Monitor unusual volume activity. Spikes above 2x average volume warrant investigation.`,
        confidence: chart.values?.length && chart.values.length > 3 ? "High" : "Moderate",
        confidenceReason: chart.values?.length && chart.values.length > 3
          ? `Based on ${chart.values.length} data points`
          : "Limited data available",
      };
    }

    // ═══════════════════════════════════════
    // GAUGE / PROGRESS RING
    // ═══════════════════════════════════════
    case "gauge":
    case "progress-ring":
    case "trust-score-chart":
    case "ai-confidence-chart":
    case "prediction-chart": {
      const label = scoreLabel(cv);
      const isTrust = chart.type === "trust-score-chart";
      const isAI = chart.type === "ai-confidence-chart" || chart.type === "prediction-chart";
      const metricName = chart.metricName || "Score";

      return {
        title: `${metricName} — ${label.charAt(0).toUpperCase() + label.slice(1)}`,
        whatIsIt: isTrust
          ? `This trust score measures the reliability and integrity of your portfolio holdings based on financial strength, governance, earnings quality, and market stability.`
          : isAI
            ? `This AI confidence meter shows how certain the model is about its prediction or analysis. Higher values indicate stronger conviction in the output.`
            : `${metricName} is a composite metric that measures the overall ${metricName.toLowerCase()} of your portfolio on a scale of 0-100.`,
        whyImportant: isTrust
          ? `Trust score helps identify holdings with governance risks, earnings manipulation potential, or financial instability. Low trust scores may indicate holdings that need closer monitoring.`
          : isAI
            ? `Understanding AI confidence helps you gauge how much weight to place on recommendations. Low-confidence predictions may need additional validation.`
            : `${metricName} provides a quick health check for your portfolio. Higher scores indicate stronger performance, while lower scores highlight areas needing improvement.`,
        interpretation: `Current ${metricName} is ${cv.toFixed(0)}/100 — ${label}. ${
          cv >= 80
            ? `This is a very strong score, indicating ${isTrust ? "high portfolio trustworthiness" : "excellent performance"} in this area.`
            : cv >= 60
              ? `This is a good score, but there's room for improvement. Focus on the specific areas dragging down the score.`
              : cv >= 40
                ? `This moderate score suggests significant room for improvement. Review the contributing factors and address weak points.`
                : `This low score requires attention. Consider taking corrective action to improve this metric.`
        }`,
        currentAnalysis: `The ${metricName} of ${cv.toFixed(0)}/100 is based on current portfolio data. ${
          target ? `Your target is ${target.toFixed(0)}, leaving a gap of ${(target - cv).toFixed(0)} points.` : ""
        }${pv ? ` ${trend === "rising" ? "This is an improvement" : "This is a decline"} from ${pv.toFixed(0)} previously.` : ""}`,
        beginnerExplanation: isTrust
          ? `Imagine a trust score like a credit score for your investments. It tells you which investments are reliable and which might have hidden problems. A high score means the investment is transparent and well-managed.`
          : isAI
            ? `Think of AI confidence like a weather forecast's certainty. When the forecast says 90% chance of rain, you'll definitely bring an umbrella. When it says 40%, you might check other sources too.`
            : `This is like a health thermometer for your ${metricName.toLowerCase()}. 80-100 means excellent, 60-79 is good, 40-59 needs attention, below 40 needs urgent action.`,
        advancedExplanation: isTrust
          ? `Trust score incorporates financial ratios (D/E, current ratio, cash flow stability), governance scores, promoter holding patterns, and earnings quality metrics. A sudden drop in trust score often precedes price deterioration.`
          : isAI
            ? `AI confidence is derived from model uncertainty, data quality, signal-to-noise ratio, and historical prediction accuracy. Confidence below 60% warrants human review.`
            : `Composite metrics weight multiple factors. Identify which sub-metrics contribute most to the current score for targeted improvement.`,
        portfolioImpact: `A ${label} ${metricName} of ${cv.toFixed(0)}/100 ${
          cv >= 60
            ? `supports your current portfolio strategy.`
            : `suggests reviewing the factors contributing to this score.`
        }${topHolding ? ` ${topHolding.symbol} at ${formatPct(topHolding.weight)} weight significantly influences this metric.` : ""}`,
        riskImpact: isTrust
          ? cv < 40
            ? "Low trust scores may indicate heightened risk of corporate governance issues or financial distress in your holdings."
            : "Current trust levels suggest manageable counterparty risk."
          : `${metricName} of ${cv.toFixed(0)}/100 corresponds to ${label.toLowerCase()} risk level.`,
        recommendation: cv < 40
          ? `Focus on improving ${metricName.toLowerCase()}. Review the specific factors contributing to the low score and create an action plan.`
          : cv < 60
            ? `Monitor ${metricName.toLowerCase()} and take incremental improvement steps. Identify specific weak areas for targeted improvement.`
            : `Your ${metricName.toLowerCase()} is strong. Continue monitoring and maintain current strategies.`,
        confidence: chart.dataPoints && chart.dataPoints > 5 ? "High" : "Moderate",
        confidenceReason: chart.dataPoints && chart.dataPoints > 5
          ? `Based on ${chart.dataPoints} data sources`
          : "Based on current snapshot data",
      };
    }

    // ═══════════════════════════════════════
    // HEATMAP
    // ═══════════════════════════════════════
    case "heatmap": {
      const positiveCells = chart.heatRows?.reduce((sum, row) => sum + row.cells.filter(c => c.value >= 0).length, 0) ?? 0;
      const totalCells = chart.heatRows?.reduce((sum, row) => sum + row.cells.length, 0) ?? 1;
      const positiveRatio = (positiveCells / totalCells) * 100;

      return {
        title: `${chart.title} Risk Heatmap`,
        whatIsIt: `This heatmap visualizes multiple risk or performance factors using color intensity. Darker or warmer colors indicate higher values, while lighter or cooler colors indicate lower values.`,
        whyImportant: `Heatmaps allow quick visual identification of areas requiring attention. They compress complex multi-dimensional data into an easily digestible format, highlighting patterns and outliers.`,
        interpretation: `${positiveRatio >= 60 ? "The overall picture shows predominantly positive signals" : "The heatmap reveals several areas needing attention"}. ${
          chart.heatRows?.length
            ? `${chart.heatRows.length} categories are tracked.`
            : ""
        }`,
        currentAnalysis: chart.heatRows?.map(row => {
          const worst = [...row.cells].sort((a, b) => a.value - b.value)[0];
          return `${row.label}: ${worst ? `Lowest in "${worst.label}" (${worst.value.toFixed(0)})` : ""}`;
        }).join(". ") || "Currently displaying risk distribution across factors.",
        beginnerExplanation: `A heatmap is like a weather temperature map for your portfolio. Red areas need attention (like hot spots), green areas are fine (cool), and the color intensity shows how urgent each area is.`,
        advancedExplanation: `Use heatmaps to identify correlated risk factors. Clusters of red in related categories may indicate systemic risk. Look for isolated red cells — these are addressable through targeted actions.`,
        portfolioImpact: chart.heatRows?.some(r => r.cells.some(c => c.value > 70))
          ? "High-stress areas in the heatmap correspond to portfolio vulnerabilities that could amplify losses during market stress."
          : "Portfolio risk factors appear within normal bounds across tracked categories.",
        riskImpact: positiveRatio < 40
          ? "Multiple risk factors elevated. Consider comprehensive portfolio review."
          : "Risk distribution appears balanced across monitored factors.",
        recommendation: positiveRatio < 40
          ? "Address the highest-value (most critical) cells first. These represent the biggest risk factors."
          : "Continue monitoring. Watch for clusters of rising values in related categories.",
        confidence: chart.heatRows?.length && chart.heatRows.length > 2 ? "High" : "Moderate",
        confidenceReason: chart.heatRows?.length && chart.heatRows.length > 2
          ? `Based on ${chart.heatRows.length} categories`
          : "Limited categories available",
      };
    }

    // ═══════════════════════════════════════
    // GOAL PROJECTION
    // ═══════════════════════════════════════
    case "goal-projection": {
      const onTrack = cv >= pv;
      const gap = target > 0 ? Math.max(0, ((target - cv) / target) * 100) : 0;

      return {
        title: `Goal Wealth Projection`,
        whatIsIt: `This projection chart shows multiple possible paths for your investment growth over time. Different scenarios (optimistic, realistic, pessimistic) help you understand the range of possible outcomes.`,
        whyImportant: `Goal projections help you assess whether your current savings rate and investment strategy are sufficient to meet your financial targets. They also show the impact of different market conditions on your progress.`,
        interpretation: `Your current trajectory is ${onTrack ? "on track" : "behind"} the required path. ${
          gap > 30
            ? `There's a significant gap of ${formatPct(gap)} between projected and required corpus. Consider increasing your SIP or adjusting your target.`
            : gap > 10
              ? `You're reasonably close to target with a ${formatPct(gap)} gap. Small adjustments to SIP may be sufficient.`
              : `You're well-positioned to meet your target.`
        }`,
        currentAnalysis: `Target corpus: ${formatInr(target)}. Current projection: ${formatInr(cv)}. ${
          chart.series?.length
            ? `Projections range from ${formatInr(Math.min(...chart.series.map(s => Math.min(...s.values))))} (pessimistic) to ${formatInr(Math.max(...chart.series.map(s => Math.max(...s.values))))} (optimistic).`
            : ""
        }`,
        beginnerExplanation: `This chart shows different possible futures for your money. The green line is the best case (everything goes well), the red line is the worst case (market struggles), and the blue line is the most likely path. The yellow line shows where you need to be to reach your goal.`,
        advancedExplanation: `Monte Carlo simulation generates these paths using historical return distributions and inflation assumptions. The gap between the realistic projection and target represents the probability-weighted shortfall. Inflation-adjusted targets (pink line) account for purchasing power erosion.`,
        portfolioImpact: `Your portfolio growth directly determines which projection path you follow. Increasing SIP or adjusting asset allocation can shift your trajectory toward optimistic outcomes.`,
        riskImpact: `Market risk is captured in the spread between optimistic and pessimistic scenarios. A wider spread indicates higher uncertainty. Consider inflation risk, which the adjusted target line represents.`,
        recommendation: gap > 30
          ? "Increase monthly SIP by at least 20% to close the gap. Consider higher equity allocation for long-term goals."
          : gap > 10
            ? "A modest SIP increase of 10% would significantly improve your probability of success."
            : "You're on track. Continue your current strategy and review annually.",
        confidence: chart.dataPoints && chart.dataPoints > 10 ? "High" : "Moderate",
        confidenceReason: chart.dataPoints && chart.dataPoints > 10
          ? `Projection based on ${chart.dataPoints} time periods`
          : "Limited projection data",
      };
    }

    // ═══════════════════════════════════════
    // STRESS TEST
    // ═══════════════════════════════════════
    case "stress-test-chart": {
      const maxLoss = Math.min(...(chart.values || [0]));
      const worstScenario = chart.labels?.[chart.values?.indexOf(Math.min(...(chart.values || [0]))) ?? 0] || "worst case";

      return {
        title: `Stress Test Impact Analysis`,
        whatIsIt: `This stress test chart simulates how your portfolio would perform under different adverse market scenarios. Each bar shows the estimated loss your portfolio would experience in that scenario.`,
        whyImportant: `Stress testing helps you prepare for adverse events before they happen. Understanding potential losses allows you to adjust your portfolio to withstand market shocks without panic selling.`,
        interpretation: `Under the most severe scenario (${worstScenario}), your portfolio could decline by approximately ${formatInr(Math.abs(maxLoss))} (${formatPct(Math.abs(maxLoss) / total * 100)} of portfolio${
          total > 0 ? ")" : ")"
        }. ${
          Math.abs(maxLoss) / total > 0.2
            ? "This level of loss may exceed typical risk tolerance thresholds."
            : Math.abs(maxLoss) / total > 0.1
              ? "Losses are significant but manageable with proper diversification."
              : "Your portfolio shows resilience against most stress scenarios."
        }`,
        currentAnalysis: `Based on current portfolio value of ${formatInr(total)}, projected losses range from ${formatInr(Math.abs(maxLoss))} in the worst case to ${formatInr(Math.abs(Math.max(...(chart.values || [0]))))} in the mildest scenario.${
          chart.labels?.length
            ? ` Scenarios tested: ${chart.labels.join(", ")}.`
            : ""
        }`,
        beginnerExplanation: `A stress test is like practicing a fire drill for your investments. It shows you what would happen to your money if the market crashed, inflation spiked, or another financial crisis occurred. Knowing this helps you prepare.`,
        advancedExplanation: `Scenarios apply correlated shocks across asset classes based on historical crisis covariance matrices. The results show tail-risk exposure. Compare losses to VaR (Value at Risk) for consistency — significant divergence suggests model risk.`,
        portfolioImpact: topHolding
          ? `Your largest holding ${topHolding.symbol} (${formatPct(topHolding.weight)} weight) is a primary driver of stress losses. Its sector and beta significantly influence scenario outcomes.`
          : `Your portfolio composition determines stress test outcomes.`,
        riskImpact: Math.abs(maxLoss) / total > 0.2
          ? "High stress losses suggest portfolio is vulnerable to market dislocations. Consider hedging or reducing concentrated positions."
          : "Stress losses are within acceptable bounds for long-term investors.",
        recommendation: Math.abs(maxLoss) / total > 0.2
          ? "Review portfolio concentration. Consider adding defensive assets (gold, debt) or hedging strategies to reduce tail risk."
          : "Your portfolio appears resilient. Continue monitoring and re-run stress tests periodically.",
        confidence: chart.values?.length && chart.values.length > 2 ? "High" : "Moderate",
        confidenceReason: chart.values?.length && chart.values.length > 2
          ? `Based on ${chart.values.length} stress scenarios`
          : "Limited scenarios available",
      };
    }

    // ═══════════════════════════════════════
    // RISK CHART
    // ═══════════════════════════════════════
    case "risk-chart": {
      return {
        title: `Risk Analysis Dashboard`,
        whatIsIt: `This risk chart visualizes your portfolio's risk profile, including volatility, drawdowns, beta, value-at-risk (VaR), and other risk metrics in an integrated view.`,
        whyImportant: `Understanding your risk profile is essential for aligning your portfolio with your risk tolerance. Risk metrics help you avoid taking more (or less) risk than intended.`,
        interpretation: `Your current risk score is ${riskScore}/100 (${scoreLabel(riskScore)}). ${
          healthScore > 0 ? `Your health score is ${healthScore}/100, suggesting ${healthScore >= 60 ? "good" : "moderate"} overall stability.` : ""
        }`,
        currentAnalysis: `Risk assessment based on portfolio data shows: risk score ${riskScore}/100, health score ${healthScore}/100${
          diversificationScore > 0 ? `, diversification ${formatPct(diversificationScore)}` : ""
        }.`,
        beginnerExplanation: `This is like a health checkup for your portfolio's risk. It looks at different aspects — how much your investments swing up and down, how much you could lose in a bad market, and whether your portfolio is well-balanced.`,
        advancedExplanation: `Key risk metrics include: VaR (potential loss at 95% confidence), beta (sensitivity to market), drawdown (peak-to-trough decline), and Sharpe ratio (risk-adjusted return). These collectively define the risk-return profile.`,
        portfolioImpact: topHolding
          ? `${topHolding.symbol} at ${formatPct(topHolding.weight)} weight significantly contributes to portfolio risk.`
          : `Your overall portfolio composition determines the risk profile.`,
        riskImpact: `Risk score of ${riskScore}/100 indicates ${scoreLabel(riskScore)} risk level. ${
          riskScore > 60
            ? "This elevated risk suggests reviewing position sizes and adding defensive coverage."
            : riskScore > 30
              ? "Risk is at moderate levels — suitable for balanced portfolios."
              : "Conservative risk posture — suitable for capital preservation."
        }`,
        recommendation: riskScore > 60
          ? "Reduce exposure to high-risk assets. Consider adding hedges or increasing cash allocation."
          : riskScore > 30
            ? "Current risk levels are appropriate for most investment horizons. Maintain discipline."
            : "Your conservative stance is suitable if capital preservation is your primary goal.",
        confidence: riskScore > 0 ? "High" : "Low",
        confidenceReason: riskScore > 0 ? "Based on actual portfolio risk data" : "Insufficient risk data available",
      };
    }

    // ═══════════════════════════════════════
    // DEFAULT
    // ═══════════════════════════════════════
    default: {
      return {
        title: `${chart.title} Overview`,
        whatIsIt: `This chart displays ${chart.title.toLowerCase()}. The visualization helps you understand patterns, trends, and distributions in your data.`,
        whyImportant: `Visual analysis helps identify patterns and anomalies that may not be apparent in raw data, supporting better investment decisions.`,
        interpretation: `Based on the current data, the ${chart.type} format shows how values are distributed ${
          chart.labels?.length ? `across ${chart.labels.length} categories` : "over time"
        }.`,
        currentAnalysis: chart.values?.length
          ? `The data ranges from ${safe(chart.minValue).toFixed(1)} to ${safe(chart.maxValue).toFixed(1)}, with a current value of ${cv.toFixed(1)}.`
          : "Insufficient data for detailed analysis.",
        beginnerExplanation: `This chart helps you visualize data in a way that makes patterns easier to spot. Different chart types work best for different kinds of data.`,
        advancedExplanation: `Consider the chart's data density, scale, and distribution. Logarithmic scales may reveal patterns that linear scales obscure.`,
        portfolioImpact: topHolding
          ? `Your portfolio composition, particularly ${topHolding.symbol} at ${formatPct(topHolding.weight)} weight, relates to this data.`
          : holdingsCount > 0
            ? `This analysis relates to your ${holdingsCount} portfolio holdings.`
            : "Portfolio data not available for contextual analysis.",
        riskImpact: riskScore > 0
          ? `Your portfolio risk score of ${riskScore}/100 provides context for interpreting this data.`
          : "Risk data not available for contextual analysis.",
        recommendation: "Review the chart data in context of your overall portfolio strategy. Consider how this information affects your investment decisions.",
        confidence: chart.dataPoints && chart.dataPoints > 3 ? "Moderate" : "Low",
        confidenceReason: chart.dataPoints && chart.dataPoints > 3
          ? `Based on ${chart.dataPoints} data points`
          : "Insufficient data for confident analysis",
      };
    }
  }
}

// ═══════════════════════════════════════════
// PORTFOLIO CONTEXT BUILDER
// ═══════════════════════════════════════════

export function buildPortfolioContext(
  holdings?: { symbol: string; company_name?: string; sector?: string; weight: number; current_value?: number; profit_loss?: number }[],
  riskReport?: { risk_score?: number; health_score?: number; diversification_score?: number; crash_survival_score?: number; goal_readiness_score?: number; financial_freedom_score?: number; portfolio_grade?: string } | null,
  trustReport?: { trust_score?: number } | null,
  goals?: any | null,
): PortfolioContext {
  if (!holdings?.length) {
    return {
      holdings: [],
      totalValue: 0,
      totalInvested: 0,
    };
  }

  const totalValue = holdings.reduce((sum, h) => sum + (h.current_value || 0), 0);
  const totalInvested = holdings.reduce((sum, h) => sum + (h.weight / 100 * (totalValue || 1)), 0);
  const sortedByWeight = [...holdings].sort((a, b) => b.weight - a.weight);

  // Compute sector weights
  const sectorMap = new Map<string, number>();
  holdings.forEach(h => {
    if (h.sector) {
      sectorMap.set(h.sector, (sectorMap.get(h.sector) || 0) + h.weight);
    }
  });
  const topSectors = Array.from(sectorMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, weight]) => ({ name, weight }));

  return {
    holdings,
    totalValue,
    totalInvested,
    riskScore: riskReport?.risk_score,
    healthScore: riskReport?.health_score,
    diversificationScore: riskReport?.diversification_score,
    crashSurvivalScore: riskReport?.crash_survival_score,
    goalReadinessScore: riskReport?.goal_readiness_score,
    financialFreedomScore: riskReport?.financial_freedom_score,
    portfolioGrade: riskReport?.portfolio_grade,
    trustScore: trustReport?.trust_score,
    topSectors,
    topHolding: sortedByWeight[0]
      ? { symbol: sortedByWeight[0].symbol, weight: sortedByWeight[0].weight }
      : undefined,
    goals,
    risk: riskReport ? riskReport as any : null,
  };
}

// ═══════════════════════════════════════════
// CHART METADATA BUILDERS
// ═══════════════════════════════════════════

export function buildChartMetadata(opts: {
  title: string;
  type: ChartType;
  symbol?: string;
  metricName?: string;
  currentValue?: number;
  previousValue?: number;
  minValue?: number;
  maxValue?: number;
  targetValue?: number;
  totalValue?: number;
  dataPoints?: number;
  labels?: string[];
  values?: number[];
  colors?: string[];
  percentages?: number[];
  series?: { name: string; values: number[]; color?: string }[];
  heatRows?: { label: string; cells: { label: string; value: number }[] }[];
}): ChartMetadata {
  return opts;
}

// ═══════════════════════════════════════════
// AI-ASSISTED EXPLANATION (if available)
// ═══════════════════════════════════════════

export async function generateAIChartExplanation(
  chart: ChartMetadata,
  portfolio: PortfolioContext
): Promise<ChartExplanation | null> {
  try {
    // Try backend AI endpoint
    const response = await fetch("http://localhost:8000/explain/chart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chart, portfolio }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (data?.explanation) {
      return data.explanation as ChartExplanation;
    }
    return null;
  } catch {
    // Fallback to deterministic
    return null;
  }
}
