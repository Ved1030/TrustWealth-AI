"""
AI Doctor Orchestrator — the master controller for the AI Doctor system.

Responsibilities:
1. Maintains conversation context per user (follow-up memory)
2. Routes questions to the correct specialist
3. Builds User Financial Snapshot before every response
4. Runs anti-hallucination verification on all data
5. Generates structured responses with confidence scores
6. Provides Action Center (priority actions, quick wins, risk warnings)
7. Tracks data sources used for transparency
"""

import json
import logging
import re
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta

from backend.services.portfolio_intelligence_engine import (
    portfolio_intelligence_engine,
    FinancialSnapshotBuilder,
    PortfolioIntelligence,
)
from backend.services.doctor_specialists import (
    DoctorResponse,
    get_specialist,
    ALL_SPECIALISTS,
)

logger = logging.getLogger("DoctorOrchestrator")

# =====================================================
# CONVERSATION MEMORY
# =====================================================

class ConversationMemory:
    """Maintains conversation context per user with TTL."""
    
    def __init__(self, ttl_minutes: int = 30):
        self._sessions: Dict[str, Dict] = {}
        self._ttl = timedelta(minutes=ttl_minutes)
    
    def get_or_create(self, user_id: str) -> dict:
        """Get or create a conversation session for the user."""
        now = datetime.utcnow()
        
        # Clean expired sessions
        expired = [uid for uid, s in self._sessions.items() 
                   if now - s.get("last_updated", now) > self._ttl]
        for uid in expired:
            del self._sessions[uid]
        
        if user_id not in self._sessions:
            self._sessions[user_id] = {
                "history": [],
                "last_context": None,
                "last_specialist": None,
                "last_updated": now,
                "created_at": now,
            }
        
        return self._sessions[user_id]
    
    def add_message(self, user_id: str, role: str, content: str):
        """Add a message to the conversation history."""
        session = self.get_or_create(user_id)
        session["history"].append({
            "role": role,
            "content": content,
            "timestamp": datetime.utcnow().isoformat(),
        })
        session["last_updated"] = datetime.utcnow()
        
        # Keep only last 20 messages
        if len(session["history"]) > 20:
            session["history"] = session["history"][-20:]
    
    def get_history(self, user_id: str) -> list:
        """Get conversation history for a user."""
        session = self.get_or_create(user_id)
        return session["history"]
    
    def set_last_context(self, user_id: str, snapshot: dict, specialist: str):
        """Store the last computed context for follow-up questions."""
        session = self.get_or_create(user_id)
        session["last_context"] = snapshot
        session["last_specialist"] = specialist
        session["last_updated"] = datetime.utcnow()
    
    def get_last_context(self, user_id: str) -> Optional[dict]:
        session = self.get_or_create(user_id)
        return session.get("last_context")
    
    def get_last_specialist(self, user_id: str) -> Optional[str]:
        session = self.get_or_create(user_id)
        return session.get("last_specialist")
    
    def clear(self, user_id: str):
        """Clear conversation history for a user."""
        if user_id in self._sessions:
            del self._sessions[user_id]


# =====================================================
# ANTI-HALLUCINATION GUARD
# =====================================================

class AntiHallucinationGuard:
    """
    Ensures every AI Doctor response is grounded in real data.
    
    Verification chain:
    1. Verify data sources exist
    2. Verify calculations completed
    3. Verify metrics were generated
    4. Build financial snapshot
    5. Only then generate AI explanation
    
    If verification fails, returns a fallback response.
    """
    
    @staticmethod
    def verify(pi: PortfolioIntelligence) -> Dict[str, Any]:
        """
        Verify the intelligence data is complete enough for a response.
        Returns {'verified': True/False, 'reason': str, 'data_available': dict}
        """
        checks = {
            "profile_data": pi.monthly_income > 0 or pi.age is not None,
            "portfolio_data": pi.total_portfolio_value > 0 or pi.holdings_count > 0,
            "goal_data": pi.goal_count > 0 or pi.total_goal_target > 0,
            "risk_data": pi.risk_score > 0 or pi.diversification_score > 0,
            "emergency_fund_data": pi.emergency_fund_score > 0,
            "retirement_data": pi.retirement_readiness_score > 0,
        }
        
        available = sum(1 for v in checks.values() if v)
        total = len(checks)
        
        if available == 0:
            return {
                "verified": False,
                "reason": "No financial data available for this user.",
                "data_available": checks,
                "available_count": 0,
            }
        
        if available <= 1:
            return {
                "verified": False,
                "reason": "Insufficient financial data. At least profile or portfolio data is needed.",
                "data_available": checks,
                "available_count": available,
            }
        
        return {
            "verified": True,
            "reason": "Sufficient data available.",
            "data_available": checks,
            "available_count": available,
        }
    
    @staticmethod
    def check_calculation(metric_name: str, value: Any) -> bool:
        """Verify a single metric is from calculation, not guesswork."""
        if value is None:
            return False
        if isinstance(value, (int, float)):
            return not (value == 0 and metric_name not in ("risk_score", "diversification_score"))
        return bool(value)


# =====================================================
# SPECIALIST EMOJI HEADERS
# =====================================================

SPECIALIST_EMOJIS = {
    "portfolio": "🩺",
    "goal": "🎯",
    "retirement": "🏖",
    "risk": "🛡",
    "diversification": "🎨",
    "wealth": "💎",
    "tax": "📋",
    "emergency_fund": "💰",
    "market": "📈",
    "crash": "🔮",
    "goal_optimizer": "⚡",
}

SPECIALIST_LABELS = {
    "portfolio": "Portfolio Doctor",
    "goal": "Goal Doctor",
    "retirement": "Retirement Doctor",
    "risk": "Risk Doctor",
    "diversification": "Diversification Doctor",
    "wealth": "Wealth Coach",
    "tax": "Tax Doctor",
    "emergency_fund": "Emergency Fund Doctor",
    "market": "Market Doctor",
    "crash": "Crash Simulator",
    "goal_optimizer": "Goal Optimizer",
}

# =====================================================
# QUESTION ROUTER
# =====================================================

class QuestionRouter:
    """
    Routes user questions to the appropriate specialist.
    
    Architecture:
    1. First, check if the message is a pure follow-up (single word, or confirmations)
       → Only THEN reuse the previous specialist
    2. Otherwise, score ALL specialists against the question using word-boundary matching
    3. The winner is the specialist with the highest score
    4. If no specialist scores > 0, default to "portfolio"
    
    Critical rule: NEVER lock the conversation into one specialist.
    Every new topic gets a fresh routing decision.
    """
    
    # Keyword-to-specialist mapping (from user specification)
    ROUTES = {
        "goal": [
            "goal", "goals", 
            "retirement", "retire",
            "house", "business", "education", "marriage",
            "target", "achievable", "achievable?",
            "probability", "success", "successful",
            "funding", "funded",
            "sip", "sip gap",
            "timeline", "deadline",
        ],
        "portfolio": [
            "portfolio", "portfolios",
            "holdings", "holding",
            "returns", "return",
            "performance", "performing",
            "allocation", "allocated",
            "investments", "invested",
            "wealth", "net worth",
        ],
        "risk": [
            "risk", "risky", "riskier",
            "danger", "dangerous",
            "crash", "crash risk",
            "drawdown",
            "loss", "losses", "losing",
            "volatile", "volatility",
        ],
        "diversification": [
            "diversification", "diversified", "diversify",
            "sector", "sectors",
            "concentration", "concentrated",
            "allocation", "allocated",
            "spread", "distributed",
            "overweight", "underweight",
        ],
        "retirement": [
            "retirement", "retire", "retired",
            "corpus",
            "retirement age",
            "pension", "pension fund",
        ],
        "emergency_fund": [
            "emergency", "emergency fund",
            "cash reserve", "cash reserves",
            "rainy day", "safety net",
            "savings", "savings account",
        ],
        "tax": [
            "tax", "taxes", "taxation",
            "80c", "80C",
            "deduction", "deductions",
            "capital gains", "capital gain",
            "ltcg", "tax saving", "tax efficient",
        ],
        "market": [
            "market", "markets",
            "nifty", "sensex",
            "trend", "trends",
            "outlook", "economy", "economic",
        ],
        "wealth": [
            "wealth", "wealthy",
            "grow", "growing",
            "build", "building",
            "improve", "improving",
            "freedom", "financial freedom",
        ],
        "crash": [
            "crash", "crashes", "crashing",
            "what if", "what would happen",
            "correction", "market crash",
            "lose", "losing money",
            "downside", "worst case",
        ],
        "goal_optimizer": [
            "optimize", "optimization",
            "priority", "priorities",
            "multiple goals", "trade-off", "tradeoff",
        ],
    }
    
    # Pure follow-up patterns (single/referencing only — NEVER route to new specialist)
    FOLLOWUP_PHRASES = {
        "yes", "no", "ok", "okay", "sure", "got it", "thanks", "thank you",
        "why?", "how?", "why", "how",
        "explain", "explain more", "elaborate",
        "tell me more", "more details", "can you explain",
        "and", "so", "then", "but", "however",
    }
    
    # Phrases that ALWAYS indicate a reference to the previous topic
    REFERENCING_PREFIXES = [
        "what if",  # General "what if" = follow-up referencing previous topic
        "can you explain", "tell me more about",
        "how about", "what about",
        "why is that", "why would that",
    ]
    
    @classmethod
    def _words(cls, text: str) -> set:
        """Extract individual words from text."""
        return set(re.findall(r"[a-zA-Z0-9]+(?:'[a-zA-Z]+)?", text.lower()))
    
    @classmethod
    def route(cls, question: str, last_specialist: Optional[str] = None) -> str:
        """
        Route a question to the appropriate specialist.
        
        Rules:
        1. Pure follow-ups (single word / confirmation) → reuse last specialist
        2. Referencing follow-ups ("what if I increase...") → reuse last specialist
        3. All other questions → score ALL specialists independently
        4. No match → default to "portfolio"
        
        Never reuse the previous specialist for a completely new topic.
        """
        q = question.lower().strip()
        q_clean = q.rstrip("?.,!")
        words_set = cls._words(q)
        
        # ── Rule 1: Pure follow-up (single word or simple confirmation) ──
        if q_clean in cls.FOLLOWUP_PHRASES:
            if last_specialist:
                return last_specialist
        
        # ── Rule 2: Referencing follow-ups ──
        if last_specialist:
            for prefix in cls.REFERENCING_PREFIXES:
                if q.startswith(prefix):
                    return last_specialist
        
        # ── Rule 3: Score ALL specialists independently ──
        scores = {}
        for specialist, keywords in cls.ROUTES.items():
            score = 0
            for keyword in keywords:
                k_lower = keyword.lower()
                # Check for multi-word keyword first
                if len(k_lower.split()) > 1:
                    if k_lower in q:
                        score += 3  # Multi-word match = high confidence
                else:
                    # Word-boundary check for single-word keywords
                    if k_lower in words_set:
                        score += 2  # Exact word match = strong signal
                    elif k_lower in q:
                        score += 1  # Substring match = weak signal
            if score > 0:
                scores[specialist] = score
        
        if scores:
            return max(scores, key=scores.get)
        
        # ── Rule 4: No match at all → default to portfolio doctor ──
        # Never fall back to last_specialist for a new question that doesn't match
        return "portfolio"


# =====================================================
# RESPONSE FORMATTER
# =====================================================

class ResponseFormatter:
    """Formats DoctorResponse into structured text and UI data."""
    
    @staticmethod
    def _get_emoji(specialist_name: str) -> str:
        """Lookup emoji by specialist name. Defaults to 🩺."""
        # Map by lowercase name
        name_map = {v.lower(): k for k, v in SPECIALIST_LABELS.items()}
        key = name_map.get(specialist_name.lower(), "portfolio")
        return SPECIALIST_EMOJIS.get(key, "🩺")
    
    @staticmethod
    def format_text(resp: DoctorResponse) -> str:
        """Format response as readable text."""
        parts = []
        
        emoji = ResponseFormatter._get_emoji(resp.specialist_name)
        parts.append(f"{emoji} **{resp.specialist_name}**")
        parts.append("")
        
        # DIRECT ANSWER (for YES/NO questions)
        if resp.direct_answer:
            answer_icon = "✅" if resp.direct_answer in ("YES", "HEALTHY", "LIKELY YES") else "⚠️" if resp.direct_answer in ("LIKELY NO", "YES, BUT ACTION NEEDED", "YES, BUT NEED IMPROVEMENT", "NEEDS ATTENTION", "MODERATELY HEALTHY") else "🔴" if resp.direct_answer in ("NO", "UNHEALTHY") else "❓"
            parts.append(f"**DIRECT ANSWER: {answer_icon} {resp.direct_answer}**")
            if resp.decision_reason:
                parts.append(f"{resp.decision_reason}")
            parts.append("")
        
        # WHAT WOULD CHANGE THE ANSWER
        if resp.what_would_change:
            parts.append(f"**💡 What Would Change The Answer?**")
            parts.append(f"{resp.what_would_change}")
            if resp.what_would_change_probability:
                parts.append(f"Expected probability after action: {resp.what_would_change_probability}%")
            parts.append("")
        
        # SUMMARY
        parts.append(f"**📝 Summary**")
        parts.append(resp.summary)
        parts.append("")
        
        # KEY FINDINGS
        if resp.key_findings:
            parts.append("**🔍 Key Findings**")
            for f in resp.key_findings:
                parts.append(f"• {f}")
            parts.append("")
        
        # RISKS
        if resp.risks:
            parts.append("**⚠️ Risks**")
            for r in resp.risks:
                parts.append(f"• {r}")
            parts.append("")
        
        # RECOMMENDED ACTIONS
        if resp.recommended_actions:
            parts.append("**💡 Recommended Actions**")
            for i, action in enumerate(resp.recommended_actions, 1):
                parts.append(f"{i}. **{action['action']}** — {action['detail']}")
                parts.append(f"   → {action['impact']}")
            parts.append("")
        
        # EXPECTED IMPACT
        if resp.expected_impact:
            parts.append(f"**🎯 Expected Impact**")
            parts.append(resp.expected_impact)
            parts.append("")
        
        # ACTION CENTER
        if resp.priority_actions:
            parts.append("**⚡ Priority Actions**")
            for a in resp.priority_actions:
                parts.append(f"• {a}")
            parts.append("")
        
        # CONFIDENCE
        parts.append(f"**✅ Confidence Score**")
        parts.append(f"{resp.confidence_score}/100")
        parts.append("")
        
        # DATA SOURCES
        if resp.data_sources_used:
            parts.append(f"**📊 Data Sources Used**")
            parts.append(", ".join(resp.data_sources_used))
        
        return "\n".join(parts)
    
    @staticmethod
    def format_ui(resp: DoctorResponse) -> dict:
        """Format response as structured UI data."""
        result = {
            "specialist": resp.specialist_name,
            "summary": resp.summary,
            "key_findings": resp.key_findings,
            "risks": resp.risks,
            "recommended_actions": resp.recommended_actions,
            "expected_impact": resp.expected_impact,
            "confidence_score": resp.confidence_score,
            "data_sources_used": resp.data_sources_used,
            "action_center": {
                "priority_actions": resp.priority_actions,
                "quick_wins": resp.quick_wins,
                "long_term_improvements": resp.long_term_improvements,
                "risk_warnings": resp.risk_warnings,
            },
        }
        # Add decision fields
        if resp.direct_answer:
            result["direct_answer"] = resp.direct_answer
            result["decision_type"] = resp.decision_type
            result["decision_reason"] = resp.decision_reason
        if resp.what_would_change:
            result["what_would_change"] = resp.what_would_change
            result["what_would_change_probability"] = resp.what_would_change_probability
        return result


# =====================================================
# QUESTION CLASSIFIER
# =====================================================

class QuestionClassifier:
    """
    Classifies user questions into types for appropriate response handling.
    
    Types:
    - YES_NO_DECISION: Expected a direct YES/NO answer
    - RISK_ASSESSMENT: Assess the level of risk
    - EXPLANATION: Explain why something is the way it is
    - OPTIMIZATION: How to improve/optimize something
    - WHAT_IF_SCENARIO: What would happen if...
    - FOLLOW_UP: Short follow-up referencing previous context
    """
    
    YES_NO_PATTERNS = [
        "will i", "can i", "should i", "am i", "is my", "is it",
        "are my", "do i", "does my", "would i", "could i",
        "am i on track", "will i reach", "can i afford",
        "should i increase", "should i reduce", "should i delay",
        "is my portfolio", "is my goal", "are my goals",
        "am i diversified", "am i ready",
        "yes or no", "is this", "are these",
        "will my", "can my", "does this",
    ]
    
    RISK_PATTERNS = [
        "risk", "danger", "threat", "exposure", "vulnerable",
        "how risky", "biggest risk", "worst case", "downside",
    ]
    
    WHAT_IF_PATTERNS = [
        "what if", "what would happen", "if i", "suppose",
        "scenario", "hypothetical", "in a crash",
    ]
    
    OPTIMIZE_PATTERNS = [
        "how to", "how can i", "how do i", "how should i",
        "optimize", "improve", "best way", "better",
        "suggest", "recommend", "advice", "help me",
        "what should", "what can",
    ]
    
    EXPLAIN_PATTERNS = [
        "why", "explain", "tell me about", "what is",
        "how does", "what does", "meaning of", "means",
    ]
    
    FOLLOW_UP_PATTERNS = [
        "yes", "no", "ok", "okay", "sure", "got it",
        "and", "so", "then", "but", "however",
        "why", "how", "what if", "explain more", "elaborate",
    ]
    
    @classmethod
    def classify(cls, question: str, history: Optional[List[Dict]] = None) -> str:
        """
        Classify a question based on content and conversation history.
        Returns one of: YES_NO_DECISION, RISK_ASSESSMENT, EXPLANATION,
        OPTIMIZATION, WHAT_IF_SCENARIO, FOLLOW_UP
        """
        q = question.lower().strip()
        words = q.split()
        
        # Detect follow-up (very short or referencing previous)
        if len(words) <= 3:
            if any(p in q for p in cls.FOLLOW_UP_PATTERNS):
                return "FOLLOW_UP"
        
        # Check for YES/NO patterns first (they're the most specific)
        for pattern in cls.YES_NO_PATTERNS:
            if q.startswith(pattern) or pattern in q:
                return "YES_NO_DECISION"
        
        # Check what-if scenarios
        for pattern in cls.WHAT_IF_PATTERNS:
            if pattern in q:
                return "WHAT_IF_SCENARIO"
        
        # Check risk assessment
        for pattern in cls.RISK_PATTERNS:
            if pattern in q:
                return "RISK_ASSESSMENT"
        
        # Check optimization
        for pattern in cls.OPTIMIZE_PATTERNS:
            if pattern in q:
                return "OPTIMIZATION"
        
        # Check explanation
        for pattern in cls.EXPLAIN_PATTERNS:
            if pattern in q:
                return "EXPLANATION"
        
        # Default: follow-up if history exists, otherwise explanation
        if history and len(history) > 0:
            return "FOLLOW_UP"
        return "EXPLANATION"


# =====================================================
# AI DOCTOR ORCHESTRATOR
# =====================================================

class AiDoctorOrchestrator:
    """
    Master orchestrator for the AI Doctor system.
    
    Flow for every request:
    1. Compute ALL portfolio intelligence (PortfolioIntelligenceEngine)
    2. Build User Financial Snapshot
    3. Run anti-hallucination verification
    4. Route question to specialist
    5. Generate structured response
    6. Store conversation context
    7. Return formatted response
    """
    
    def __init__(self):
        self.engine = portfolio_intelligence_engine
        self.memory = ConversationMemory(ttl_minutes=30)
        self.guard = AntiHallucinationGuard()
        self.router = QuestionRouter()
        self.formatter = ResponseFormatter()
    
    def chat(self, user_id: str, message: str) -> dict:
        """
        Main chat endpoint.
        
        Args:
            user_id: The user's ID
            message: The user's question
        
        Returns:
            Structured response with all AI Doctor data
        """
        logger.info(f"[ORCHESTRATOR] Chat: user={user_id} message='{message[:100]}'")
        
        # Step 1: Compute ALL portfolio intelligence
        pi = self.engine.compute_all(user_id)
        
        # Step 2: Build User Financial Snapshot
        snapshot = FinancialSnapshotBuilder.build(pi)
        
        # Step 3: Anti-hallucination verification
        verification = self.guard.verify(pi)
        
        if not verification["verified"]:
            # Return the fallback response
            return {
                "success": False,
                "error": verification["reason"],
                "data_available": verification["data_available"],
                "insufficient_data": True,
                "specialist": "System",
            }
        
        # Step 4: Route question to specialist
        last_specialist = self.memory.get_last_specialist(user_id)
        specialist_name = self.router.route(message, last_specialist)
        specialist = get_specialist(specialist_name)
        
        # Step 5: Generate structured response
        resp = specialist.respond(pi, snapshot, message)
        
        # Step 6: Store conversation context
        self.memory.add_message(user_id, "user", message)
        self.memory.set_last_context(user_id, snapshot, specialist_name)
        self.memory.add_message(user_id, "assistant", resp.summary)
        
        # Step 7: Check if confidence is too low
        if resp.confidence_score < 60:
            resp.summary = (
                "⚠️ **Recommendations based on limited data.**\n\n" + resp.summary
            )
        
        # Step 8: Format and return
        return {
            "success": True,
            "user_id": user_id,
            "specialist": specialist_name,
            "specialist_label": resp.specialist_name,
            "text": self.formatter.format_text(resp),
            "ui": self.formatter.format_ui(resp),
            "snapshot": snapshot,
            "verification": {
                "verified": verification["verified"],
                "available_sources": verification["available_count"],
            },
            "insufficient_data": False,
        }
    
    def get_snapshot(self, user_id: str) -> dict:
        """Get the user's financial snapshot."""
        pi = self.engine.compute_all(user_id)
        snapshot = FinancialSnapshotBuilder.build(pi)
        return {
            "success": True,
            "snapshot": snapshot,
            "verification": self.guard.verify(pi),
        }
    
    def get_context(self, user_id: str) -> dict:
        """
        Get full context for the UI (all metrics, scores, etc.)
        This powers the Portfolio Doctor dashboard.
        """
        pi = self.engine.compute_all(user_id)
        snapshot = FinancialSnapshotBuilder.build(pi)
        
        return {
            "success": True,
            "scores": {
                "health_score": pi.portfolio_health_score,
                "risk_score": pi.risk_score,
                "diversification_score": pi.diversification_score,
                "crash_survival_score": pi.stress_test_resilience,
                "goal_readiness_score": pi.goal_success_probability,
                "financial_freedom_score": pi.financial_freedom_score,
            },
            "grade": self._compute_grade(pi.portfolio_health_score),
            "portfolio_summary": {
                "total_value": pi.total_portfolio_value,
                "total_invested": pi.total_invested,
                "total_pnl": pi.total_pnl,
                "return_percentage": pi.portfolio_return_pct,
                "holdings_count": pi.holdings_count,
            },
            "goal_summary": {
                "goal_count": pi.goal_count,
                "success_probability": pi.goal_success_probability,
                "monthly_sip_gap": pi.monthly_sip_gap,
                "funding_ratio": pi.goal_funding_ratio,
            },
            "risk_summary": {
                "risk_score": pi.risk_score,
                "crash_risk": pi.crash_risk,
                "concentration_risk": pi.concentration_risk,
                "emergency_fund_score": pi.emergency_fund_score,
            },
            "wealth_summary": {
                "financial_freedom_score": pi.financial_freedom_score,
                "wealth_growth_score": pi.wealth_growth_score,
                "retirement_readiness_score": pi.retirement_readiness_score,
            },
            "confidence": {
                "ai_confidence": pi.ai_confidence,
                "data_completeness": pi.data_completeness,
                "calculation_confidence": pi.calculation_confidence,
            },
            "action_center": self._get_action_center(pi, snapshot),
            "snapshot": snapshot,
            "specialists": list(ALL_SPECIALISTS.keys()),
        }
    
    def _compute_grade(self, score: float) -> str:
        thresholds = [("A+", 95), ("A", 88), ("B+", 78), ("B", 65), ("C", 0)]
        for grade, threshold in thresholds:
            if score >= threshold:
                return grade
        return "C"
    
    def _get_action_center(self, pi: PortfolioIntelligence, snapshot: dict) -> dict:
        """Generate action center items for the UI."""
        actions = {
            "priority_actions": [],
            "quick_wins": [],
            "long_term_improvements": [],
            "risk_warnings": [],
        }
        
        # Priority actions
        if pi.diversification_score < 50:
            actions["priority_actions"].append({
                "action": "Improve Diversification",
                "detail": f"Add {max(2, 8 - pi.sector_count)} new sectors",
                "impact": "Reduces concentration risk",
            })
        if pi.emergency_fund_score < 50:
            gap = max(0, pi.monthly_expenses * 6 - pi.emergency_fund)
            actions["priority_actions"].append({
                "action": "Build Emergency Fund",
                "detail": f"Need ₹{gap:,.0f} more for 6-month target",
                "impact": "Critical financial safety net",
            })
        if pi.monthly_sip_gap > 0:
            actions["priority_actions"].append({
                "action": "Close SIP Gap",
                "detail": f"Increase SIP by ₹{pi.monthly_sip_gap:,.0f}/month",
                "impact": "Improves goal achievement probability",
            })
        if pi.risk_score > 60:
            actions["priority_actions"].append({
                "action": "Reduce Portfolio Risk",
                "detail": f"Current risk score: {pi.risk_score}/100",
                "impact": "Protects portfolio from downturns",
            })
        
        # Quick wins
        if pi.holdings_count < 5:
            actions["quick_wins"].append("Add 2-3 new holdings from different sectors")
        if pi.emergency_fund_months < 3:
            gap_3mo = max(0, pi.monthly_expenses * 3 - pi.emergency_fund)
            actions["quick_wins"].append(f"Save ₹{gap_3mo:,.0f} for 3-month emergency fund")
        if pi.monthly_sip_gap > 0:
            actions["quick_wins"].append(f"Increase SIP by ₹{pi.monthly_sip_gap:,.0f}/month")
        if not actions["quick_wins"]:
            actions["quick_wins"].append("Review portfolio for rebalancing opportunities")
        
        # Long-term improvements
        if pi.goal_success_probability < 70:
            actions["long_term_improvements"].append("Comprehensive goal review and SIP restructuring")
        if pi.retirement_readiness_score < 50:
            actions["long_term_improvements"].append("Retirement-focused investment strategy review")
        actions["long_term_improvements"].append("Regular quarterly portfolio rebalancing")
        actions["long_term_improvements"].append("Annual financial plan review")
        
        # Risk warnings
        if pi.risk_score > 60:
            actions["risk_warnings"].append(f"High risk score: {pi.risk_score}/100")
        if pi.crash_risk > 50:
            actions["risk_warnings"].append(f"Elevated crash risk: {pi.crash_risk}/100")
        if pi.concentration_risk > 40:
            actions["risk_warnings"].append(f"Significant concentration risk: {pi.concentration_risk}%")
        if pi.emergency_fund_score < 40:
            actions["risk_warnings"].append(f"Emergency fund covers only {pi.emergency_fund_months} months")
        
        return actions
    
    def get_history(self, user_id: str) -> list:
        """Get conversation history for a user."""
        return self.memory.get_history(user_id)
    
    def clear_history(self, user_id: str):
        """Clear conversation history."""
        self.memory.clear(user_id)


# Singleton
orchestrator = AiDoctorOrchestrator()
