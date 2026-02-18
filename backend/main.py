# backend/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# =====================================================
# ROUTES IMPORT
# =====================================================

from backend.routes import (
    sentiment_routes,
    risk_routes,
    recommendation_routes,
    trust_routes,
    crash_routes,
    goal_routes,
    stress_routes,
    doctor_routes,
    portfolio_routes,
    stock_routes
)

from backend.routes.auth_routes import router as auth_router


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

# Auth
app.include_router(auth_router)

# Core routes
app.include_router(sentiment_routes.router)
app.include_router(risk_routes.router)
app.include_router(recommendation_routes.router)
app.include_router(trust_routes.router)
app.include_router(crash_routes.router)
app.include_router(goal_routes.router)
app.include_router(stress_routes.router)
app.include_router(doctor_routes.router)
app.include_router(portfolio_routes.router)

# Stock routes (prefix already defined in router)
app.include_router(stock_routes.router)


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

    logger.info("TrustWealth AI Backend Started Successfully")


# =====================================================
# SHUTDOWN EVENT
# =====================================================

@app.on_event("shutdown")
def shutdown_event():

    logger.info("TrustWealth AI Backend Shutdown")
