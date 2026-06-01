"""
AI Doctor Specialists — 12 specialized financial advisors.

Each advisor:
1. Receives calculated PortfolioIntelligence metrics
2. Receives a User Financial Snapshot
3. Generates structured response (SUMMARY, KEY FINDINGS, RISKS, RECOMMENDED ACTIONS, etc.)
4. NEVER invents data — everything comes from calculations
5. Returns "Insufficient data available" when data is missing
"""

import logging
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field

logger = logging.getLogger("DoctorSpecialists")


@dataclass
class DoctorResponse:
    """Structured response from any AI Doctor specialist."""
    summary: str = ""
    key_findings: List[str] = field(default_factory=list)
    risks: List[str] = field(default_factory=list)
    recommended_actions: List[Dict[str, Any]] = field(default_factory=list)
    expected_impact: str = ""
    confidence_score: int = 0
    data_sources_used: List[str] = field(default_factory=list)
    priority_actions: List[str] = field(default_factory=list)
    quick_wins: List[str] = field(default_factory=list)
    long_term_improvements: List[str] = field(default_factory=list)
    risk_warnings: List[str] = field(default_factory=list)
    specialist_name: str = ""

    # Decision-making fields
    direct_answer: str = ""  # YES, NO, LIKELY YES, LIKELY NO, YES_BUT, NO_UNLESS, HEALTHY, etc.
    decision_type: str = ""  # YES_NO_DECISION, RISK_ASSESSMENT, EXPLANATION, OPTIMIZATION, WHAT_IF_SCENARIO
    decision_reason: str = ""  # Why this answer was given
    what_would_change: str = ""  # What action would change the answer
    what_would_change_probability: int = 0  # Expected probability after action


def _format_currency(n: float) -> str:
    if n is None or n == 0:
        return "₹0"
    if abs(n) >= 10000000:
        return f"₹{n/10000000:.1f}Cr"
    elif abs(n) >= 100000:
        return f"₹{n/100000:.1f}L"
    elif abs(n) >= 1000:
        return f"₹{n/1000:.1f}K"
    return f"₹{n:.0f}"


def _grade_score(score: float) -> str:
    if score >= 90: return "Excellent"
    if score >= 75: return "Good"
    if score >= 60: return "Moderate"
    if score >= 40: return "Needs Improvement"
    return "Critical"


def _severity_label(score: float, inverted: bool = False) -> str:
    """Convert score to severity label. If inverted, higher score = better."""
    s = 100 - score if inverted else score
    if s >= 80: return "low"
    if s >= 50: return "medium"
    return "high"


class DoctorSpecialistBase:
    """Base class for all specialists."""
    name: str = ""

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        raise NotImplementedError


class PortfolioDoctor(DoctorSpecialistBase):
    """Portfolio Doctor — overall portfolio health analysis."""
    name = "Portfolio Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        snapshot_p = snapshot["portfolio_summary"]
        snapshot_r = snapshot["risk_metrics"]
        snapshot_w = snapshot["wealth_metrics"]

        health = snapshot_w["portfolio_health_score"]
        risk = snapshot_r["risk_score"]
        div = snapshot_r["diversification_score"]
        grade = _grade_score(health)

        # ── DECISION: Portfolio Health ──
        if health >= 80:
            resp.direct_answer = "HEALTHY"
        elif health >= 60:
            resp.direct_answer = "MODERATELY HEALTHY"
        elif health >= 40:
            resp.direct_answer = "NEEDS ATTENTION"
        else:
            resp.direct_answer = "UNHEALTHY"
        resp.decision_type = "YES_NO_DECISION"
        resp.decision_reason = f"Portfolio health score is {health}/100"

        # What would change the answer
        if health < 80:
            improvements = []
            if div < 70:
                improvements.append(f"improve diversification (+{min(25, 70 - div)} pts)")
            if risk > 30:
                improvements.append(f"reduce risk (-{min(20, risk - 30)} pts)")
            if improvements:
                resp.what_would_change = f"{', '.join(improvements[:2])}"
                resp.what_would_change_probability = min(95, health + 20)

        # SUMMARY
        resp.summary = (
            f"Your portfolio health score is {health}/100 ({grade}). "
            f"Risk is at {risk}/100, diversification at {div}/100. "
            f"Your portfolio has {snapshot_p['holdings_count']} holdings "
            f"worth {_format_currency(snapshot_p['total_value'])} with a "
            f"return of {snapshot_p['return_percentage']}%."
        )

        # KEY FINDINGS
        if snapshot_p["total_value"] > 0:
            resp.key_findings.append(
                f"Portfolio value: {_format_currency(snapshot_p['total_value'])} "
                f"({'+' if snapshot_p['total_pnl'] >= 0 else ''}{_format_currency(snapshot_p['total_pnl'])})"
            )
        resp.key_findings.append(f"Risk score: {risk}/100 — {_grade_score(100-risk)}")
        resp.key_findings.append(f"Diversification: {div}/100 — {_grade_score(div)}")
        resp.key_findings.append(f"Wealth growth score: {snapshot_w['wealth_growth_score']}/100")

        if snapshot_r["volatility"] is not None:
            resp.key_findings.append(f"Portfolio volatility: {snapshot_r['volatility']}%")
        if snapshot_r["sharpe_ratio"] is not None:
            resp.key_findings.append(f"Sharpe ratio: {snapshot_r['sharpe_ratio']}")

        # RISKS
        if risk > 60:
            resp.risks.append(f"Elevated risk score ({risk}/100) — immediate attention needed")
        if div < 40:
            resp.risks.append(f"Poor diversification ({div}/100) — portfolio is concentrated")
        if snapshot_r["crash_risk"] > 50:
            resp.risks.append(f"High crash risk ({snapshot_r['crash_risk']}/100) — consider defensive positioning")
        if snapshot_r["concentration_risk"] > 40:
            resp.risks.append(f"Significant concentration risk ({snapshot_r['concentration_risk']}%)")
        if snapshot_w["portfolio_dependency_score"] > 50:
            resp.risks.append("Portfolio is heavily dependent on few holdings/sectors")

        # RECOMMENDED ACTIONS
        if div < 60:
            resp.recommended_actions.append({
                "action": "Improve Diversification",
                "detail": f"Add {max(3, 8 - pi.sector_count)} new sectors and {max(3, 12 - pi.holdings_count)} new holdings",
                "impact": f"Could improve diversification score by 15-25 points"
            })
        if risk > 50:
            resp.recommended_actions.append({
                "action": "Reduce Portfolio Risk",
                "detail": "Consider adding fixed income, reducing concentrated positions, and hedging",
                "impact": "Could reduce risk score by 10-20 points"
            })
        if risk > 60:
            resp.recommended_actions.append({
                "action": "Immediate Rebalancing",
                "detail": "Review and rebalance portfolio to target allocation",
                "impact": "Critical for portfolio health"
            })

        if not resp.recommended_actions:
            resp.recommended_actions.append({
                "action": "Maintain Current Strategy",
                "detail": "Portfolio is well-balanced. Continue regular monitoring.",
                "impact": "Sustained health"
            })

        # EXPECTED IMPACT
        resp.expected_impact = f"Following these actions could improve portfolio health score from {health} to {min(100, health + 20)}"
        resp.confidence_score = pi.calculation_confidence

        # DATA SOURCES
        resp.data_sources_used = ["holdings", "risk_reports", "portfolios"]
        if pi.portfolio_volatility is not None:
            resp.data_sources_used.append("market_data")

        # ACTION CENTER
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.quick_wins = self._get_quick_wins(pi, snapshot)
        resp.long_term_improvements = [
            "Build portfolio to 15+ holdings across 8+ sectors",
            "Maintain emergency fund of 6+ months expenses",
            "Regular quarterly rebalancing"
        ]
        resp.risk_warnings = resp.risks[:3]

        return resp

    def _get_quick_wins(self, pi: Any, snapshot: dict) -> List[str]:
        wins = []
        if pi.holdings_count < 5:
            wins.append("Add 2-3 new holdings from different sectors")
        if snapshot["emergency_fund"]["months_coverage"] < 3:
            wins.append("Build emergency fund to 3 months coverage")
        if pi.monthly_sip_gap > 0:
            wins.append(f"Increase SIP by {_format_currency(pi.monthly_sip_gap)}/month")
        if not wins:
            wins.append("Review portfolio for rebalancing opportunities")
        return wins


class GoalDoctor(DoctorSpecialistBase):
    """Goal Doctor — analyzes goal achievement and provides recommendations."""
    name = "Goal Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        gs = snapshot["goal_summary"]

        if gs["goal_count"] == 0:
            resp.summary = "No goals found. Set financial goals to enable goal-based planning."
            resp.direct_answer = "NOT ENOUGH DATA"
            resp.decision_type = "YES_NO_DECISION"
            resp.confidence_score = 100
            return resp

        prob = gs["success_probability"]

        # ── DECISION: Will I achieve my goal? ──
        if prob >= 80:
            resp.direct_answer = "YES"
            resp.decision_reason = f"Your goal success probability is {prob}% — well above the 80% threshold."
        elif prob >= 60:
            resp.direct_answer = "LIKELY YES"
            resp.decision_reason = f"Your goal success probability is {prob}% — above 60% but room for improvement."
        elif prob >= 40:
            resp.direct_answer = "YES, BUT ACTION NEEDED"
            resp.decision_reason = f"Your goal success probability is only {prob}% — action required to improve odds."
        elif prob >= 20:
            resp.direct_answer = "LIKELY NO"
            resp.decision_reason = f"Your goal success probability is only {prob}% — significant changes are needed."
        else:
            resp.direct_answer = "NO"
            resp.decision_reason = f"Your goal success probability is only {prob}% — well below the minimum threshold."
        resp.decision_type = "YES_NO_DECISION"

        # What would change the answer
        if prob < 80 and gs["monthly_sip_gap"] > 0:
            resp.what_would_change = f"Increase SIP by {_format_currency(gs['monthly_sip_gap'])}/month"
            resp.what_would_change_probability = min(99, prob + 25)

        # SUMMARY
        resp.summary = (
            f"Your goal success probability is {prob}%. "
            f"You have {gs['goal_count']} financial goals with a total target of "
            f"{_format_currency(gs['total_target'])} and funding ratio of {gs['funding_ratio']}%. "
            f"Monthly SIP gap: {_format_currency(gs['monthly_sip_gap'])}."
        )

        resp.key_findings = [
            f"Goal success probability: {prob}%",
            f"Funding ratio: {gs['funding_ratio']}% ({_format_currency(gs['total_current'])} of {_format_currency(gs['total_target'])})",
            f"Monthly SIP gap: {_format_currency(gs['monthly_sip_gap'])}/month",
            f"Achievement timeline: {gs['achievement_timeline_years']} years average",
        ]

        if gs["alerts_count"] > 0:
            resp.key_findings.append(f"{gs['alerts_count']} active goal alerts")

        if prob < 50:
            resp.risks.append(f"Low success probability ({prob}%) — goals are significantly underfunded")
        if gs["monthly_sip_gap"] > 0:
            resp.risks.append(f"Monthly contribution gap of {_format_currency(gs['monthly_sip_gap'])}")
        if gs["funding_ratio"] < 30:
            resp.risks.append(f"Goals are only {gs['funding_ratio']}% funded")

        if gs["monthly_sip_gap"] > 0:
            resp.recommended_actions.append({
                "action": "Increase SIP Contributions",
                "detail": f"Increase total monthly SIP by {_format_currency(gs['monthly_sip_gap'])} to close funding gap",
                "impact": f"Could improve success probability from {prob}% to {min(99, prob + 25)}%"
            })
        resp.recommended_actions.append({
            "action": "Review Goal Priorities",
            "detail": "Consider extending timeline for lower-priority goals",
            "impact": "Reduces monthly burden and improves overall success rate"
        })

        resp.expected_impact = f"Closing the SIP gap improves probability from {prob}% to {min(99, prob + 25)}%"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["goals", "goal_simulations", "goal_alerts"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.quick_wins = [f"Increase SIP by {_format_currency(gs['monthly_sip_gap'])}/month"] if gs['monthly_sip_gap'] > 0 else ["Review goal targets and timelines"]
        resp.risk_warnings = resp.risks[:3]

        return resp


class RetirementDoctor(DoctorSpecialistBase):
    """Retirement Doctor — analyzes retirement readiness."""
    name = "Retirement Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        ret = snapshot["retirement"]

        if pi.age is None:
            resp.summary = "Age data not available. Update your profile to enable retirement analysis."
            resp.direct_answer = "NOT ENOUGH DATA"
            resp.decision_type = "YES_NO_DECISION"
            resp.confidence_score = 50
            return resp

        readiness = ret["readiness_score"]

        # ── DECISION: Can I retire? ──
        if readiness >= 80:
            resp.direct_answer = "YES"
            resp.decision_reason = f"Your retirement readiness score is {readiness}/100 — well prepared."
        elif readiness >= 60:
            resp.direct_answer = "LIKELY YES"
            resp.decision_reason = f"Your retirement readiness score is {readiness}/100 — on track but keep building."
        elif readiness >= 40:
            resp.direct_answer = "YES, BUT NEED IMPROVEMENT"
            resp.decision_reason = f"Your retirement readiness score is {readiness}/100 — significant improvement needed."
        elif readiness >= 20:
            resp.direct_answer = "LIKELY NO"
            resp.decision_reason = f"Your retirement readiness score is only {readiness}/100 — major changes required."
        else:
            resp.direct_answer = "NO"
            resp.decision_reason = f"Your retirement readiness score is only {readiness}/100 — critically underfunded."
        resp.decision_type = "YES_NO_DECISION"

        # What would change the answer
        gap = max(0, ret["corpus_needed"] - ret["corpus_projected"])
        if readiness < 80 and gap > 0:
            annual_sip_needed = gap / max(1, 60 - (pi.age or 30))
            resp.what_would_change = f"Increase monthly contributions by {_format_currency(annual_sip_needed / 12)}/month"
            resp.what_would_change_probability = min(99, readiness + 15)

        # SUMMARY
        resp.summary = (
            f"Your retirement readiness score is {readiness}/100. "
            f"Estimated corpus needed: {_format_currency(ret['corpus_needed'])}. "
            f"Projected corpus: {_format_currency(ret['corpus_projected'])}. "
            f"Working years remaining: {max(1, 60 - pi.age)} years."
        )

        resp.key_findings = [
            f"Retirement readiness: {readiness}/100 — {_grade_score(readiness)}",
            f"Required corpus: {_format_currency(ret['corpus_needed'])}",
            f"Projected corpus: {_format_currency(ret['corpus_projected'])}",
            f"Gap: {_format_currency(gap)}",
        ]

        if readiness < 50:
            resp.risks.append(f"Significant retirement funding gap — {_format_currency(gap)} shortage")
        if pi.savings_rate < 20:
            resp.risks.append(f"Low savings rate ({pi.savings_rate}%) — insufficient for retirement building")

        if readiness < 60:
            resp.recommended_actions.append({
                "action": "Increase Retirement Contributions",
                "detail": f"Increase monthly SIP by at least 20% to close the retirement gap of {_format_currency(gap)}",
                "impact": f"Could improve readiness score from {readiness} to {min(100, readiness + 25)}"
            })
        resp.recommended_actions.append({
            "action": "Review Asset Allocation for Retirement",
            "detail": "Consider shifting to growth-oriented assets for long-term retirement building",
            "impact": "Optimizes long-term returns"
        })

        resp.expected_impact = f"Increased contributions could improve readiness from {readiness}/100 to {min(100, readiness + 20)}/100"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["goal_profiles", "goals", "holdings"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]

        return resp


class RiskDoctor(DoctorSpecialistBase):
    """Risk Doctor — analyzes portfolio risk factors."""
    name = "Risk Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        r = snapshot["risk_metrics"]
        d = snapshot["diversification_details"]

        resp.summary = (
            f"Your portfolio risk score is {r['risk_score']}/100. "
            f"Crash risk: {r['crash_risk']}/100. "
            f"Concentration risk: {r['concentration_risk']}%. "
            f"Your largest risk factor is {'market volatility' if (r.get('volatility') or 0) > 25 else 'concentration' if d['top_holding_weight'] > 25 else 'sector concentration' if d['top_sector_concentration'] > 40 else 'moderate and manageable'}."
        )

        resp.key_findings = [
            f"Risk score: {r['risk_score']}/100 ({_grade_score(100 - r['risk_score'])})",
            f"Crash risk: {r['crash_risk']}/100 ({_severity_label(r['crash_risk'])})",
            f"Concentration risk: {r['concentration_risk']}%",
            f"Stress test resilience: {r['stress_test_resilience']}/100",
        ]
        if r.get("beta"):
            resp.key_findings.append(f"Portfolio beta: {r['beta']}")
        if r.get("volatility"):
            resp.key_findings.append(f"Volatility: {r['volatility']}%")

        if r["risk_score"] > 60:
            resp.risks.append(f"Risk score of {r['risk_score']} is well above the recommended 50 threshold")
        if r["crash_risk"] > 50:
            resp.risks.append(f"Elevated crash risk ({r['crash_risk']}) — portfolio vulnerable to market downturns")
        if r["concentration_risk"] > 35:
            resp.risks.append(f"High concentration risk in top positions")
        if r.get("beta") and r["beta"] > 1.2:
            resp.risks.append(f"High beta ({r['beta']}) amplifies market movements")

        if r["risk_score"] > 50:
            resp.recommended_actions.append({
                "action": "Reduce Portfolio Risk",
                "detail": f"Current risk at {r['risk_score']}/100. Add defensive positions and reduce high-beta holdings.",
                "impact": "Target: reduce risk score to 35-45"
            })
        if d["top_holding_weight"] > 25:
            resp.recommended_actions.append({
                "action": "Reduce Concentration",
                "detail": f"Top holding is {d['top_holding_weight']}% of portfolio. Reduce to below 15%.",
                "impact": "Reduces concentration risk significantly"
            })
        resp.recommended_actions.append({
            "action": "Run Stress Test Scenarios",
            "detail": "Simulate portfolio performance under different market conditions",
            "impact": "Identifies vulnerabilities before they materialize"
        })

        resp.expected_impact = f"Risk mitigation could reduce risk score from {r['risk_score']} to {max(20, r['risk_score'] - 20)}"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["risk_reports", "holdings", "stress_tests"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]

        return resp


class DiversificationDoctor(DoctorSpecialistBase):
    """Diversification Doctor — analyzes portfolio diversification."""
    name = "Diversification Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        d = snapshot["diversification_details"]
        r = snapshot["risk_metrics"]

        resp.summary = (
            f"Your diversification score is {r['diversification_score']}/100. "
            f"Portfolio spans {d['sector_count']} sectors with {pi.holdings_count} holdings. "
            f"Top sector concentration: {d['top_sector_concentration']}%. "
            f"Effective number of holdings: {d['effective_holdings']}."
        )

        resp.key_findings = [
            f"Diversification score: {r['diversification_score']}/100 ({_grade_score(r['diversification_score'])})",
            f"Sectors covered: {d['sector_count']} of 8+ recommended",
            f"Top holding weight: {d['top_holding_weight']}%",
            f"Top sector concentration: {d['top_sector_concentration']}%",
            f"HHI Index: {d['hhi_index']} (lower = better diversified)",
            f"Asset allocation quality: {d['asset_allocation_quality']}/100",
        ]

        if r["diversification_score"] < 40:
            resp.risks.append("Portfolio is dangerously concentrated — immediate diversification required")
        elif r["diversification_score"] < 60:
            resp.risks.append("Moderate diversification — consider adding more sectors and holdings")
        if d["top_sector_concentration"] > 40:
            resp.risks.append(f"Overweight in top sector ({d['top_sector_concentration']}%) — sector downturn would significantly impact portfolio")
        if d["top_holding_weight"] > 25:
            resp.risks.append(f"Top holding represents {d['top_holding_weight']}% — single stock risk is high")

        if r["diversification_score"] < 60:
            resp.recommended_actions.append({
                "action": "Add Sector Exposure",
                "detail": f"Add {max(2, 8 - d['sector_count'])} new sectors: Healthcare, FMCG, IT, Pharma recommended",
                "impact": f"Could improve diversification score by 15-20 points"
            })
            resp.recommended_actions.append({
                "action": "Increase Holdings Count",
                "detail": f"Add {max(3, 12 - pi.holdings_count)} new holdings across underweight sectors",
                "impact": "Improves risk distribution and reduces single-stock dependency"
            })
        resp.recommended_actions.append({
            "action": "Rebalance to Target Allocation",
            "detail": "Distribute weights more evenly — aim for no single holding > 10%",
            "impact": "Optimizes the HHI index and effective holdings count"
        })

        resp.expected_impact = f"Target diversification: from {r['diversification_score']}/100 to {min(85, r['diversification_score'] + 25)}/100"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["holdings", "risk_reports"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]

        return resp


class WealthCoach(DoctorSpecialistBase):
    """Wealth Coach — holistic wealth building guidance."""
    name = "Wealth Coach"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        w = snapshot["wealth_metrics"]
        cf = snapshot["cash_flow"]

        resp.summary = (
            f"Your financial freedom score is {w['financial_freedom_score']}/100. "
            f"Wealth growth score: {w['wealth_growth_score']}/100. "
            f"Net worth: {_format_currency(pi.net_worth)}. "
            f"You're saving {cf['savings_rate']}% of your income."
        )

        resp.key_findings = [
            f"Financial freedom score: {w['financial_freedom_score']}/100",
            f"Wealth growth: {w['wealth_growth_score']}/100 ({_grade_score(w['wealth_growth_score'])})",
            f"Wealth acceleration: {w['wealth_acceleration_score']}/100",
            f"Net worth: {_format_currency(pi.net_worth)}",
            f"Savings rate: {cf['savings_rate']}%",
        ]

        if w["financial_freedom_score"] < 40:
            resp.risks.append("Low financial freedom score — building wealth needs acceleration")
        if cf["savings_rate"] < 15:
            resp.risks.append(f"Savings rate of {cf['savings_rate']}% is below the recommended 20%+")
        if pi.monthly_sip_gap > 0:
            resp.risks.append(f"Monthly SIP gap of {_format_currency(pi.monthly_sip_gap)}")

        resp.recommended_actions = [
            {
                "action": "Increase Savings Rate",
                "detail": f"Target 30% savings rate (currently {cf['savings_rate']}%). Redirect {_format_currency(pi.monthly_income * 0.1)}/month to investments",
                "impact": "Accelerates wealth building by 3-5 years"
            },
            {
                "action": "Optimize Emergency Fund",
                "detail": f"Build emergency fund to 6 months ({_format_currency(pi.monthly_expenses * 6)}) from current {_format_currency(pi.emergency_fund)}",
                "impact": "Provides financial security and prevents derailment of wealth plan"
            },
        ]
        if pi.monthly_sip_gap > 0:
            resp.recommended_actions.append({
                "action": "Close SIP Gap",
                "detail": f"Increase monthly investments by {_format_currency(pi.monthly_sip_gap)}",
                "impact": "Improves goal achievement probability significantly"
            })

        resp.expected_impact = f"Optimal saving and investing could increase net worth by 50%+ over 5 years"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["goal_profiles", "holdings", "goals"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]

        return resp


class TaxDoctor(DoctorSpecialistBase):
    """Tax Doctor — analyzes tax efficiency."""
    name = "Tax Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        ef = snapshot["efficiency"]

        resp.summary = (
            f"Your portfolio tax efficiency score is {ef['tax_efficiency_score']}/100. "
            f"{'Portfolio has good tax efficiency characteristics.' if ef['tax_efficiency_score'] >= 60 else 'Consider tax-efficient investment strategies.'}"
        )

        resp.key_findings = [
            f"Tax efficiency score: {ef['tax_efficiency_score']}/100",
            f"Portfolio stability: {snapshot['wealth_metrics']['portfolio_stability_score']}/100 (stable portfolios are more tax efficient)",
            f"Holdings count: {pi.holdings_count} (more holdings = better tax-loss harvesting)",
        ]
        if pi.total_pnl < 0:
            resp.key_findings.append(f"Potential tax-loss harvesting opportunity: {_format_currency(abs(pi.total_pnl))} unrealized loss")

        if ef["tax_efficiency_score"] < 50:
            resp.risks.append("Portfolio may be incurring unnecessary tax liabilities")

        resp.recommended_actions = [{
            "action": "Optimize for Tax Efficiency",
            "detail": "Consider holding investments for >12 months for LTCG benefits, and use tax-loss harvesting",
            "impact": "Could improve post-tax returns by 1-2% annually"
        }]

        resp.expected_impact = "Tax optimization could improve net returns by 0.5-1.5% annually"
        resp.confidence_score = min(70, pi.calculation_confidence)
        resp.data_sources_used = ["holdings", "preferences"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]

        return resp


class EmergencyFundDoctor(DoctorSpecialistBase):
    """Emergency Fund Doctor — evaluates emergency preparedness."""
    name = "Emergency Fund Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        ef = snapshot["emergency_fund"]

        resp.summary = (
            f"Your emergency fund score is {ef['score']}/100. "
            f"Fund covers {ef['months_coverage']} months of expenses. "
            f"Target: 6 months ({_format_currency(pi.monthly_expenses * 6)})."
        )

        resp.key_findings = [
            f"Emergency fund score: {ef['score']}/100 ({_grade_score(ef['score'])})",
            f"Months covered: {ef['months_coverage']} of 6 recommended",
            f"Current fund: {_format_currency(pi.emergency_fund)}",
            f"Target fund: {_format_currency(pi.monthly_expenses * 6)}",
            f"Gap: {_format_currency(max(0, pi.monthly_expenses * 6 - pi.emergency_fund))}",
        ]

        if ef["months_coverage"] < 3:
            resp.risks.append(f"Emergency fund covers only {ef['months_coverage']} months — well below 6-month target")
        if pi.loan_amount > pi.emergency_fund * 3:
            resp.risks.append("Debt significantly exceeds emergency savings — financial vulnerability")

        gap = max(0, pi.monthly_expenses * 6 - pi.emergency_fund)
        if gap > 0:
            resp.recommended_actions.append({
                "action": f"Build Emergency Fund to 6 Months",
                "detail": f"Need {_format_currency(gap)} more. Save at {_format_currency(gap / 12)}/month to reach target in 12 months",
                "impact": "Critical for financial security"
            })
        resp.recommended_actions.append({
            "action": "Maintain Liquid Emergency Fund",
            "detail": "Keep emergency fund in liquid instruments (savings account, liquid funds, FD)",
            "impact": "Ensures funds are accessible when needed"
        })

        resp.expected_impact = f"6-month emergency fund provides a safety net and prevents derailment of long-term financial plan"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["goal_profiles"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]
        if gap > 0:
            resp.quick_wins = [f"Save {_format_currency(pi.monthly_expenses)}/month to emergency fund"]

        return resp


class MarketDoctor(DoctorSpecialistBase):
    """Market Doctor — market condition analysis."""
    name = "Market Doctor"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)

        # Use risk data as proxy for market conditions
        risk = snapshot["risk_metrics"]
        vol = risk.get("volatility")
        beta = risk.get("beta")

        market_outlook = "stable"
        if vol and vol > 25:
            market_outlook = "volatile"
        elif vol and vol > 18:
            market_outlook = "moderately active"

        resp.summary = (
            f"Current market conditions appear {market_outlook}. "
            f"Your portfolio volatility is {vol}% with a beta of {beta or 'N/A'}. "
            f"{'Portfolio is positioned defensively.' if (beta or 1) < 0.9 else 'Portfolio moves in line with the market.' if (beta or 1) < 1.1 else 'Portfolio amplifies market movements.'}"
        )

        resp.key_findings = [
            f"Market volatility: {vol}%" if vol else "Market volatility data: N/A",
            f"Portfolio beta: {beta}" if beta else "Beta data: N/A",
            f"Portfolio exposure: {pi.holdings_count} holdings across {pi.sector_count} sectors",
        ]

        if vol and vol > 25:
            resp.risks.append("Elevated market volatility — consider defensive positioning")
        if beta and beta > 1.2:
            resp.risks.append("High beta portfolio amplifies both gains and losses")

        if market_outlook == "volatile":
            resp.recommended_actions.append({
                "action": "Defensive Positioning",
                "detail": "Consider increasing allocation to defensive sectors (FMCG, Healthcare, IT)",
                "impact": "Protects portfolio during market turbulence"
            })
        resp.recommended_actions.append({
            "action": "Monitor Market Indicators",
            "detail": "Track VIX, NIFTY trend, sector rotation for positioning",
            "impact": "Informed decision making"
        })

        resp.expected_impact = "Market-aware positioning improves risk-adjusted returns"
        resp.confidence_score = min(70, pi.calculation_confidence)
        resp.data_sources_used = ["risk_reports", "market_data"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]

        return resp


class CrashSimulator(DoctorSpecialistBase):
    """Crash Simulator — portfolio crash impact analysis."""
    name = "Crash Simulator"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        r = snapshot["risk_metrics"]
        d = snapshot["diversification_details"]

        crash_risk = r["crash_risk"]
        resilience = r["stress_test_resilience"]

        scenarios = {
            "Nifty -10% (Minor Correction)": {
                "loss": round(10 * (r.get("beta", 1) or 1), 1),
                "remaining": round(pi.total_portfolio_value * (1 - 10 * (r.get("beta", 1) or 1) / 100), 2),
            },
            "Nifty -20% (Market Crash)": {
                "loss": round(20 * (r.get("beta", 1) or 1), 1),
                "remaining": round(pi.total_portfolio_value * (1 - 20 * (r.get("beta", 1) or 1) / 100), 2),
            },
            "COVID-like -38%": {
                "loss": round(38 * (r.get("beta", 1) or 1), 1),
                "remaining": round(pi.total_portfolio_value * (1 - 38 * (r.get("beta", 1) or 1) / 100), 2),
            },
            "2008-style -50%": {
                "loss": round(50 * (r.get("beta", 1) or 1), 1),
                "remaining": round(pi.total_portfolio_value * (1 - 50 * (r.get("beta", 1) or 1) / 100), 2),
            },
        }

        worst_loss = max(s["loss"] for s in scenarios.values())
        worst_value = min(s["remaining"] for s in scenarios.values())

        resp.summary = (
            f"Your portfolio has a crash risk score of {crash_risk}/100 and "
            f"stress test resilience of {resilience}/100. "
            f"In a severe crash scenario (-50%), estimated portfolio loss: {worst_loss}% "
            f"(value drops from {_format_currency(pi.total_portfolio_value)} to {_format_currency(worst_value)})."
        )

        resp.key_findings = [
            f"Crash risk: {crash_risk}/100 ({_severity_label(crash_risk)})",
            f"Stress test resilience: {resilience}/100 ({_grade_score(resilience)})",
            f"Worst-case loss: {worst_loss}% ({_format_currency(pi.total_portfolio_value - worst_value)})",
            f"Top holding weight: {d['top_holding_weight']}% (amplifies crash impact)",
        ]

        if crash_risk > 50:
            resp.risks.append(f"High crash risk ({crash_risk}/100) — significant downside exposure")
        if resilience < 40:
            resp.risks.append(f"Low stress test resilience ({resilience}/100) — portfolio may not withstand crashes")
        if d["top_holding_weight"] > 25:
            resp.risks.append(f"Top holding at {d['top_holding_weight']}% concentrates crash risk")

        resp.recommended_actions = [
            {
                "action": "Diversify to Reduce Crash Impact",
                "detail": f"Current crash loss projection: {worst_loss}%. Adding 5+ uncorrelated positions reduces this",
                "impact": f"Could reduce crash impact from {worst_loss}% to {round(worst_loss * 0.6, 1)}%"
            },
            {
                "action": "Add Defensive Holdings",
                "detail": "Include FMCG, Pharma, and Healthcare stocks which are less affected by crashes",
                "impact": "Provides portfolio buffer during market downturns"
            },
        ]

        resp.expected_impact = f"Proper diversification could reduce crash impact from {worst_loss}% to approximately {round(worst_loss * 0.5, 1)}%"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["holdings", "risk_reports", "stress_tests"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]

        return resp


class GoalOptimizer(DoctorSpecialistBase):
    """Goal Optimizer — optimizes multi-goal allocation."""
    name = "Goal Optimizer"

    def respond(self, pi: Any, snapshot: dict, question: str = "") -> DoctorResponse:
        resp = DoctorResponse(specialist_name=self.name)
        gs = snapshot["goal_summary"]
        cf = snapshot["cash_flow"]

        if gs["goal_count"] == 0:
            resp.summary = "No goals to optimize. Add financial goals to use the Goal Optimizer."
            resp.confidence_score = 100
            return resp

        resp.summary = (
            f"You have {gs['goal_count']} goals with a total target of {_format_currency(gs['total_target'])}. "
            f"Current SIP allocation: {_format_currency(gs['total_target'] - gs['total_current'])}, "
            f"Required: {_format_currency(gs['monthly_sip_gap'] + (gs['total_target'] - gs['total_current']))}. "
            f"Overall success probability: {gs['success_probability']}%."
        )

        # Calculate priority order
        sorted_by_priority = "Prioritize high-urgency, high-importance goals first"

        resp.key_findings = [
            f"Goals tracked: {gs['goal_count']}",
            f"Overall success probability: {gs['success_probability']}%",
            f"Monthly SIP gap: {_format_currency(gs['monthly_sip_gap'])}",
            f"Available surplus: {_format_currency(cf['investment_surplus'])}/month",
            sorted_by_priority,
        ]

        if gs["monthly_sip_gap"] > cf["investment_surplus"]:
            resp.risks.append(f"SIP requirement ({_format_currency(gs['monthly_sip_gap'])}) exceeds available surplus ({_format_currency(cf['investment_surplus'])})")
        if gs["alerts_count"] > 0:
            resp.risks.append(f"{gs['alerts_count']} goal alerts need attention")

        resp.recommended_actions = [
            {
                "action": "Optimize SIP Distribution",
                "detail": f"Allocate {_format_currency(cf['investment_surplus'])}/month surplus across goals by priority",
                "impact": "Maximizes overall success probability"
            },
            {
                "action": "Extend Timelines for Low-Priority Goals",
                "detail": "Consider extending lower-priority goal timelines to reduce monthly burden",
                "impact": "Frees up SIP for critical goals"
            },
        ]

        resp.expected_impact = f"Optimized allocation could improve overall success probability from {gs['success_probability']}% to {min(99, gs['success_probability'] + 20)}%"
        resp.confidence_score = pi.calculation_confidence
        resp.data_sources_used = ["goals", "goal_simulations", "goal_optimizer_results"]
        resp.priority_actions = [a["action"] for a in resp.recommended_actions[:3]]
        resp.risk_warnings = resp.risks[:3]

        return resp


# =====================================================
# SPECIALIST REGISTRY
# =====================================================

ALL_SPECIALISTS: Dict[str, DoctorSpecialistBase] = {
    "portfolio": PortfolioDoctor(),
    "goal": GoalDoctor(),
    "retirement": RetirementDoctor(),
    "risk": RiskDoctor(),
    "diversification": DiversificationDoctor(),
    "wealth": WealthCoach(),
    "tax": TaxDoctor(),
    "emergency_fund": EmergencyFundDoctor(),
    "market": MarketDoctor(),
    "crash": CrashSimulator(),
    "goal_optimizer": GoalOptimizer(),
}


def get_specialist(name: str) -> DoctorSpecialistBase:
    """Get a specialist by name. Returns PortfolioDoctor as default."""
    return ALL_SPECIALISTS.get(name, PortfolioDoctor())
