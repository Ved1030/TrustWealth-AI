# backend/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# =====================================================
# ROUTES IMPORT
# =====================================================

from backend.routes import (
    sentiment_routes,
    recommendation_routes,
    trust_routes,
    crash_routes,
    goal_routes,
    stress_routes,
    doctor_routes,
    stock_routes
)

from backend.routes.portfolio_upload_routes import router as portfolio_upload_router
from backend.routes.market_routes import router as market_router
from backend.routes.analytics_routes import router as analytics_router
from backend.routes.goal_engine_routes import router as goal_engine_router
from backend.routes.trust_engine_routes import router as trust_engine_router
from backend.routes.assistant import router as assistant_router
from backend.routes.risk import router as risk_router

# Supabase-backed routes
from backend.routes.supabase_auth_routes import router as supabase_auth_router
from backend.routes.supabase_portfolio_routes import router as supabase_portfolio_router
from backend.routes.profile_routes import router as profile_router
from backend.routes.holdings_routes import router as holdings_router
from backend.routes.goals_routes import router as goals_router
from backend.routes.watchlist_routes import router as watchlist_router
from backend.routes.settings_routes import router as settings_router
from backend.routes.conversations_routes import router as conversations_router
from backend.routes.goal_intelligence_routes import router as goal_intelligence_router


# =====================================================
# MIDDLEWARE IMPORT
# =====================================================

from backend.middleware import (
    LoggingMiddleware,
    PerformanceMiddleware,
    ErrorHandlerMiddleware
)


# =====================================================
# EXCEPTION HANDLERS
# =====================================================

from backend.exceptions import (
    TrustWealthException,
    trustwealth_exception_handler,
    generic_exception_handler
)


# =====================================================
# LOGGER
# =====================================================

from utils.logger import LoggerManager


# =====================================================
# CREATE APP
# =====================================================

app = FastAPI(
    title="TrustWealth AI",
    description="Explainable AI Portfolio Manager",
    version="1.0.0"
)

logger = LoggerManager.get_logger("Main")


# =====================================================
# CORS (MUST BE FIRST)
# =====================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================================================
# CUSTOM MIDDLEWARE
# =====================================================

app.add_middleware(ErrorHandlerMiddleware)
app.add_middleware(LoggingMiddleware)
app.add_middleware(PerformanceMiddleware)


# =====================================================
# EXCEPTION HANDLERS
# =====================================================

app.add_exception_handler(
    TrustWealthException,
    trustwealth_exception_handler
)

app.add_exception_handler(
    Exception,
    generic_exception_handler
)


# =====================================================
# ROUTERS REGISTRATION
# =====================================================

# Core routes
app.include_router(sentiment_routes.router)
app.include_router(risk_router)
app.include_router(recommendation_routes.router)
app.include_router(trust_routes.router)
app.include_router(crash_routes.router)
app.include_router(goal_routes.router)
app.include_router(stress_routes.router)
app.include_router(doctor_routes.router)

# Stock routes (prefix already defined in router)
app.include_router(stock_routes.router)

# Portfolio upload routes (Supabase-backed, handles /portfolio/*)
app.include_router(portfolio_upload_router)

# Market routes
app.include_router(market_router)

# Analytics routes
app.include_router(analytics_router)

# Recommendations (plural) routes
from backend.routes import recommendations_routes as recommendations_routes_module
app.include_router(recommendations_routes_module.router)

# Search routes
from backend.routes import search_routes as search_routes_module
app.include_router(search_routes_module.router)

# Goal engine routes (AI wealth journey engine)
app.include_router(goal_engine_router)

# Trust engine routes (AI investment trust intelligence)
app.include_router(trust_engine_router)

# AI Assistant routes
app.include_router(assistant_router)

# Market Intelligence routes (from market_intelligence_routes.py)
from backend.routes.market_intelligence_routes import router as market_intel_router
app.include_router(market_intel_router)

# Supabase Auth
app.include_router(supabase_auth_router)

# Profile management
app.include_router(profile_router)

# Portfolio (Supabase-backed)
app.include_router(supabase_portfolio_router)

# Holdings CRUD
app.include_router(holdings_router)

# Goals CRUD
app.include_router(goals_router)

# Watchlist CRUD
app.include_router(watchlist_router)

# Settings CRUD
app.include_router(settings_router)

# AI Conversations CRUD
app.include_router(conversations_router)

# Portfolio Stock routes
from backend.routes.portfolio_stock_routes import router as portfolio_stock_router
app.include_router(portfolio_stock_router)

# Chart Explanation routes
from backend.routes.explain_routes import router as explain_router
app.include_router(explain_router)

# Goal Intelligence routes
app.include_router(goal_intelligence_router)

# =====================================================
# ROOT
# =====================================================

@app.get("/")
def root():

    logger.info("Root endpoint accessed")

    return {
        "success": True,
        "message": "TrustWealth AI Backend Running"
    }


# =====================================================
# HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "success": True,
        "status": "healthy"
    }


# =====================================================
# STARTUP EVENT
# =====================================================

@app.on_event("startup")
def startup_event():
    from backend.services.supabase_service import supabase_service
    if supabase_service.is_available:
        logger.info("Supabase connection established")
    else:
        logger.warning("Supabase not configured — falling back to SQLite/local storage")

    logger.info("TrustWealth AI Backend Started Successfully")


# =====================================================
# SHUTDOWN EVENT
# =====================================================

@app.on_event("shutdown")
def shutdown_event():

    logger.info("TrustWealth AI Backend Shutdown")
