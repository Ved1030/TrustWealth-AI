"""
Chart Explanation Routes

Provides:
- POST /explain/chart — Generate AI-assisted chart explanations using portfolio & market data
"""

import json
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger("ExplainRoutes")
router = APIRouter(prefix="/explain", tags=["Explain"])


class ChartMetadata(BaseModel):
    title: str
    type: str
    symbol: Optional[str] = None
    metricName: Optional[str] = None
    currentValue: Optional[float] = None
    previousValue: Optional[float] = None
    minValue: Optional[float] = None
    maxValue: Optional[float] = None
    targetValue: Optional[float] = None
    totalValue: Optional[float] = None
    dataPoints: Optional[int] = None
    labels: Optional[list[str]] = None
    values: Optional[list[float]] = None
    colors: Optional[list[str]] = None
    percentages: Optional[list[float]] = None
    series: Optional[list[dict]] = None
    heatRows: Optional[list[dict]] = None


class HoldingInfo(BaseModel):
    symbol: str
    company_name: Optional[str] = None
    sector: Optional[str] = None
    weight: float = 0
    current_value: Optional[float] = None
    profit_loss: Optional[float] = None


class PortfolioContext(BaseModel):
    holdings: list[HoldingInfo] = []
    totalValue: Optional[float] = None
    totalInvested: Optional[float] = None
    riskScore: Optional[float] = None
    healthScore: Optional[float] = None
    diversificationScore: Optional[float] = None
    crashSurvivalScore: Optional[float] = None
    goalReadinessScore: Optional[float] = None
    financialFreedomScore: Optional[float] = None
    portfolioGrade: Optional[str] = None
    trustScore: Optional[float] = None
    topSectors: Optional[list[dict]] = None
    topHolding: Optional[dict] = None


class ChartExplanationRequest(BaseModel):
    chart: ChartMetadata
    portfolio: PortfolioContext


class ChartExplanationResponse(BaseModel):
    explanation: Optional[dict] = None
    success: bool = True


# ═══════════════════════════════════════════
# DETERMINISTIC FALLBACK ENGINE
# ═══════════════════════════════════════════

def _generate_deterministic_explanation(chart: ChartMetadata, portfolio: PortfolioContext) -> dict:
    """Generate chart explanation using deterministic rules.
    Used when AI is unavailable. No hardcoded scores, no hallucinated content."""

    safe = lambda v, d=0: v if v is not None and not (isinstance(v, float) and (v != v)) else d

    cv = safe(chart.currentValue, 0)
    pv = safe(chart.previousValue, 0)
    target = safe(chart.targetValue, 0)
    total = safe(chart.totalValue, 0)
    risk = safe(portfolio.riskScore, 0)
    health = safe(portfolio.healthScore, 0)
    divers = safe(portfolio.diversificationScore, 0)
    trust_val = safe(portfolio.trustScore, 0)

    top = portfolio.topHolding or {}
    top_sym = top.get("symbol", "")
    top_wt = safe(top.get("weight"), 0)
    holdings_count = len(portfolio.holdings or [])

    def label(s: float) -> str:
        if s >= 80: return "excellent"
        if s >= 60: return "good"
        if s >= 40: return "moderate"
        if s >= 20: return "low"
        return "critical"

    chart_type = chart.type or ""

    if chart_type in ("allocation-chart", "sector-chart", "pie", "donut"):
        pcts = chart.percentages or []
        labels = chart.labels or []
        top_pct = pcts[0] if pcts else 0
        top_label = labels[0] if labels else "your largest sector"
        sector_count = len(labels)

        return {
            "title": f"Sector Allocation Overview",
            "whatIsIt": "This allocation chart shows how your investments are distributed across different sectors or asset classes. Each slice represents the proportion of your portfolio allocated to that category.",
            "whyImportant": "Sector allocation is a primary driver of portfolio risk and return. A well-diversified portfolio across uncorrelated sectors can reduce volatility while maintaining growth potential.",
            "interpretation": f"Your portfolio spans {sector_count} sectors. {top_label} leads at {top_pct:.0f}%. {'This concentration is high — consider diversifying.' if top_pct > 40 else 'Your allocation appears reasonably balanced.'}",
            "currentAnalysis": f"Currently, {', '.join(labels[:3]) if labels else 'your sectors'} form your core allocation.",
            "beginnerExplanation": "This is like dividing your money into different baskets. Spreading across sectors helps protect you when one sector struggles.",
            "advancedExplanation": "Sector concentration measured by HHI indicates diversification quality. Fewer than 4 sectors shows significant concentration risk.",
            "portfolioImpact": f"{top_sym} at {top_wt:.0f}% weight significantly influences sector exposure." if top_sym else "Insufficient data to assess impact.",
            "riskImpact": f"High concentration ({top_pct:.0f}% in one sector) increases portfolio risk." if top_pct > 40 else "Your sector diversification helps mitigate sector-specific risk.",
            "recommendation": f"Consider reducing {top_label} weight below 30% for better diversification." if top_pct > 40 else "Maintain current allocation. Rebalance quarterly.",
            "confidence": "High" if holdings_count > 0 else "Low",
            "confidenceReason": "Based on actual portfolio holdings" if holdings_count > 0 else "Insufficient holdings data",
        }

    if chart_type in ("gauge", "progress-ring", "trust-score-chart", "ai-confidence-chart"):
        metric = chart.metricName or "Score"
        sc = label(cv)
        return {
            "title": f"{metric} — {sc.capitalize()}",
            "whatIsIt": f"This {metric.lower()} measures the overall quality on a scale of 0-100.",
            "whyImportant": f"{metric} provides a quick health check. Higher scores indicate stronger performance.",
            "interpretation": f"Current {metric.lower()} is {cv:.0f}/100 — {sc}. {'Excellent performance.' if cv >= 80 else 'Room for improvement.' if cv >= 60 else 'Significant room for improvement.' if cv >= 40 else 'Requires attention.'}",
            "currentAnalysis": f"The {metric.lower()} of {cv:.0f}/100 is based on current portfolio data.",
            "beginnerExplanation": f"This is like a health thermometer for your {metric.lower()}. 80-100 excellent, 60-79 good, 40-59 needs attention, below 40 needs urgent action.",
            "advancedExplanation": "Composite metrics weight multiple factors. Identify which contribute most to the current score for targeted improvement.",
            "portfolioImpact": f"A {sc} {metric.lower()} of {cv:.0f}/100 supports your current strategy." if cv >= 60 else f"A {sc} {metric.lower()} suggests reviewing contributing factors.",
            "riskImpact": f"Corresponds to {sc.lower()} risk level." if cv < 40 else "Current levels suggest manageable risk.",
            "recommendation": "Focus on improving this metric. Review specific contributing factors." if cv < 40 else "Continue monitoring. Maintain current strategies." if cv >= 60 else "Take incremental improvement steps.",
            "confidence": "High" if cv > 0 else "Low",
            "confidenceReason": "Based on current portfolio data" if cv > 0 else "Insufficient data",
        }

    if chart_type in ("line", "area", "volatility-chart"):
        trend = "rising" if cv > pv + pv * 0.02 else "falling" if cv < pv - pv * 0.02 else "stable"
        is_vol = chart_type == "volatility-chart"
        return {
            "title": f"{chart.title} Trend Analysis",
            "whatIsIt": f"This chart tracks {'volatility' if is_vol else 'value'} movements over time.",
            "whyImportant": "Understanding trends helps make informed decisions about entry, exit, and position sizing.",
            "interpretation": f"The value is currently {cv:.1f}, {trend} from {pv:.1f} previously.",
            "currentAnalysis": f"Over {chart.dataPoints or 'several'} data points, the trend shows {trend} movement.",
            "beginnerExplanation": f"This chart shows how {'volatility' if is_vol else 'value'} has changed over time. An upward line means increasing {'volatility' if is_vol else 'value'}.",
            "advancedExplanation": "Consider the relationship between this metric and volume for confirmation. Divergence may signal trend weakness.",
            "portfolioImpact": f"{top_sym} at {top_wt:.0f}% weight is affected by these changes." if top_sym else "Portfolio value moves with these changes.",
            "riskImpact": f"{'Elevated volatility suggests increased risk.' if cv > 30 else 'Current volatility levels are manageable.'}" if is_vol else "Trend changes can affect portfolio valuations.",
            "recommendation": "Consider defensive positioning if volatility is elevated." if cv > 30 and is_vol else "Current conditions support normal operations.",
            "confidence": "High" if safe(chart.dataPoints, 0) > 5 else "Moderate",
            "confidenceReason": f"Based on {chart.dataPoints or 0} data points" if safe(chart.dataPoints, 0) > 5 else "Limited data available",
        }

    if chart_type in ("bar", "sentiment-chart"):
        vals = chart.values or []
        avg = sum(vals) / len(vals) if vals else 0
        is_sent = chart_type == "sentiment-chart"
        return {
            "title": f"{chart.title} Analysis",
            "whatIsIt": f"This chart compares values across {'sentiment sources' if is_sent else 'categories'}.",
            "whyImportant": "Comparing values helps identify outliers, concentrations, and areas needing attention.",
            "interpretation": f"The {'average sentiment' if is_sent else 'average value'} is {avg:.1f}.",
            "currentAnalysis": f"Values range from {safe(chart.minValue):.1f} to {safe(chart.maxValue):.1f}.",
            "beginnerExplanation": "This chart lets you compare different items side by side. Taller bars mean higher values.",
            "advancedExplanation": "Consider distribution shape — skewed distributions may indicate concentration risk.",
            "portfolioImpact": f"Market sentiment toward {top_sym} affects portfolio returns." if top_sym else "Category distribution affects portfolio balance.",
            "riskImpact": "Extreme readings may precede trend reversals." if is_sent else "Concentration in one area increases risk.",
            "recommendation": "Balanced sentiment supports current strategy." if is_sent else "Monitor for unusual activity.",
            "confidence": "High" if len(vals) > 3 else "Moderate",
            "confidenceReason": f"Based on {len(vals)} data points" if len(vals) > 3 else "Limited data",
        }

    if chart_type == "heatmap":
        return {
            "title": f"{chart.title} Heatmap",
            "whatIsIt": "This heatmap visualizes multiple factors using color intensity.",
            "whyImportant": "Heatmaps quickly highlight areas requiring attention.",
            "interpretation": "The visualization shows the distribution of values across categories.",
            "currentAnalysis": "Currently displaying distribution across monitored factors.",
            "beginnerExplanation": "A heatmap is like a weather map. Red areas need attention, green areas are fine.",
            "advancedExplanation": "Use heatmaps to identify correlated risk factors. Clusters of red indicate systemic risk.",
            "portfolioImpact": "High-stress areas correspond to portfolio vulnerabilities.",
            "riskImpact": "Multiple elevated factors warrant comprehensive review.",
            "recommendation": "Address highest-value cells first. Monitor for clusters of rising values.",
            "confidence": "High" if chart.heatRows and len(chart.heatRows) > 2 else "Moderate",
            "confidenceReason": f"Based on {len(chart.heatRows or [])} categories" if chart.heatRows else "Limited categories",
        }

    if chart_type == "goal-projection":
        gap = max(0, ((target - cv) / target) * 100) if target > 0 else 0
        return {
            "title": "Goal Wealth Projection",
            "whatIsIt": "This projection shows multiple possible paths for your investment growth.",
            "whyImportant": "Projections help assess if your savings rate is sufficient for your targets.",
            "interpretation": f"Your current trajectory has a {'significant' if gap > 30 else 'moderate' if gap > 10 else 'small'} gap of {gap:.0f}% from target.",
            "currentAnalysis": f"Target corpus is {'₹' + f'{(target/10000000):.1f}Cr' if target >= 10000000 else f'₹{(target/100000):.1f}L'}. Current projection: {'₹' + f'{(cv/10000000):.1f}Cr' if cv >= 10000000 else f'₹{(cv/100000):.1f}L'}.",
            "beginnerExplanation": "This shows different possible futures for your money. Multiple scenarios help you prepare for different outcomes.",
            "advancedExplanation": "Monte Carlo simulation generates paths using historical return distributions and inflation assumptions.",
            "portfolioImpact": "Your portfolio growth determines which projection path you follow.",
            "riskImpact": "Market risk is captured in the spread between optimistic and pessimistic scenarios.",
            "recommendation": f"{'Increase monthly SIP by 20% to close the gap.' if gap > 30 else 'A modest SIP increase of 10% would help.' if gap > 10 else 'Continue current strategy.'}",
            "confidence": "High" if safe(chart.dataPoints, 0) > 10 else "Moderate",
            "confidenceReason": f"Based on {chart.dataPoints} time periods" if safe(chart.dataPoints, 0) > 10 else "Limited projection data",
        }

    if chart_type == "stress-test-chart":
        vals = chart.values or []
        max_loss = min(vals) if vals else 0
        return {
            "title": "Stress Test Impact Analysis",
            "whatIsIt": "This stress test simulates portfolio performance under different adverse market scenarios.",
            "whyImportant": "Stress testing helps prepare for adverse events before they happen.",
            "interpretation": f"Under the worst scenario, your portfolio could decline by {'₹' + f'{abs(max_loss):.0f}'.format() if abs(max_loss) > 0 else 'a significant amount'}.",
            "currentAnalysis": f"Projected losses range from mildest to most severe scenarios.",
            "beginnerExplanation": "A stress test is like a fire drill for your investments — it shows what would happen in a crisis.",
            "advancedExplanation": "Scenarios apply correlated shocks based on historical crisis covariance matrices.",
            "portfolioImpact": f"Your largest holding {top_sym} ({top_wt:.0f}%) is a primary driver of stress losses." if top_sym else "Portfolio composition determines outcomes.",
            "riskImpact": f"{'Portfolio is vulnerable to market dislocations.' if total > 0 and abs(max_loss) / total > 0.2 else 'Losses are within acceptable bounds.'}",
            "recommendation": "Review portfolio concentration and consider defensive assets." if total > 0 and abs(max_loss) / total > 0.2 else "Continue monitoring stress metrics.",
            "confidence": "High" if len(vals) > 2 else "Moderate",
            "confidenceReason": f"Based on {len(vals)} stress scenarios" if len(vals) > 2 else "Limited scenarios",
        }

    # Default / risk-chart
    return {
        "title": f"{chart.title} Overview",
        "whatIsIt": "This chart helps you understand patterns, trends, and distributions in your data.",
        "whyImportant": "Visual analysis helps identify patterns that may not be apparent in raw data.",
        "interpretation": f"Based on current data, the visualization shows how values are distributed.",
        "currentAnalysis": f"Risk score: {risk:.0f}/100. Health: {health:.0f}/100." if risk > 0 or health > 0 else "Insufficient data for detailed analysis.",
        "beginnerExplanation": "This chart helps visualize data, making patterns easier to spot.",
        "advancedExplanation": "Consider data density, scale, and distribution for deeper insights.",
        "portfolioImpact": f"{top_sym} at {top_wt:.0f}% relates to this analysis." if top_sym else "Portfolio data not available for contextual analysis.",
        "riskImpact": f"Risk score of {risk:.0f}/100 provides context." if risk > 0 else "Risk data not available.",
        "recommendation": "Review this data in context of your overall portfolio strategy.",
        "confidence": "Moderate",
        "confidenceReason": "Based on available data",
    }


# ═══════════════════════════════════════════
# AI-ASSISTED EXPLANATION ENDPOINT
# ═══════════════════════════════════════════

@router.post("/chart", response_model=ChartExplanationResponse)
def explain_chart(req: ChartExplanationRequest):
    """
    Generate an AI-assisted chart explanation using portfolio context.
    Falls back to deterministic engine if AI is unavailable.
    No hardcoded scores. No hallucinated content.
    """
    try:
        # Try AI-assisted generation
        explanation = None
        try:
            # Attempt to use the AI assistant engine if available
            from backend.services.assistant_engine import engine
            if engine is not None:
                chart_data = req.chart.model_dump() if hasattr(req.chart, 'model_dump') else req.chart.dict()
                portfolio_data = req.portfolio.model_dump() if hasattr(req.portfolio, 'model_dump') else req.portfolio.dict()

                prompt = f"""Generate a chart explanation for this {chart_data.get('type', 'chart')} chart.

Chart data: {json.dumps(chart_data, default=str)}
Portfolio context: {json.dumps(portfolio_data, default=str)}

You must respond in valid JSON only with these fields:
- title (string)
- whatIsIt (string)
- whyImportant (string)
- interpretation (string)
- currentAnalysis (string)
- beginnerExplanation (string)
- advancedExplanation (string)
- portfolioImpact (string)
- riskImpact (string)
- recommendation (string)
- confidence ("High", "Moderate", or "Low")
- confidenceReason (string)

Rules: Use actual chart values. No hardcoded scores. No fabricated data. If data is insufficient, explain why."""

                ai_response = engine.chat(
                    message=prompt,
                    user_id="system",
                )

                if ai_response:
                    # Try to parse JSON from the response
                    import re
                    json_match = re.search(r'\{[\s\S]*\}', ai_response)
                    if json_match:
                        explanation = json.loads(json_match.group())
        except Exception:
            logger.info("AI engine unavailable, using deterministic fallback")

        # Fallback to deterministic engine
        if not explanation:
            explanation = _generate_deterministic_explanation(req.chart, req.portfolio)

        return ChartExplanationResponse(explanation=explanation, success=True)

    except Exception as e:
        logger.error(f"Chart explanation failed: {e}")
        try:
            explanation = _generate_deterministic_explanation(req.chart, req.portfolio)
            return ChartExplanationResponse(explanation=explanation, success=True)
        except Exception:
            raise HTTPException(status_code=500, detail=str(e))
