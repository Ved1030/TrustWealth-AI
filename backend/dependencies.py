# backend/dependencies.py

from backend.services.sentiment_service import SentimentService
from backend.services.risk_service import RiskService
from backend.services.recommendation_service import RecommendationService
from backend.services.trust_service import TrustService
from backend.services.crash_service import CrashService
from backend.services.goal_service import GoalService
from backend.services.stress_service import StressService
from backend.services.doctor_service import DoctorService
from backend.services.portfolio_service import PortfolioService


# Service instances (singleton pattern)

sentiment_service = SentimentService()

risk_service = RiskService()

recommendation_service = RecommendationService()

trust_service = TrustService()

crash_service = CrashService()

goal_service = GoalService()

stress_service = StressService()

doctor_service = DoctorService()

portfolio_service = PortfolioService()


# Dependency functions

def get_sentiment_service():
    return sentiment_service


def get_risk_service():
    return risk_service


def get_recommendation_service():
    return recommendation_service


def get_trust_service():
    return trust_service


def get_crash_service():
    return crash_service


def get_goal_service():
    return goal_service


def get_stress_service():
    return stress_service


def get_doctor_service():
    return doctor_service


def get_portfolio_service():
    return portfolio_service
