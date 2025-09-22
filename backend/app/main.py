"""
Main FastAPI application for Employee Performance Monitoring Platform.
"""
import uuid
from contextlib import asynccontextmanager
from typing import Dict, Any

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST
import structlog
import time

from app.core.config import settings
from app.core.database import engine, Base
from app.api.v1 import api_router

# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer() if settings.log_format == "json" else structlog.dev.ConsoleRenderer(),
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    wrapper_class=structlog.stdlib.BoundLogger,
    cache_logger_on_first_use=True,
)

logger = structlog.get_logger()

# Prometheus metrics
REQUEST_COUNT = Counter(
    'performance_api_requests_total',
    'Total API requests',
    ['method', 'endpoint', 'status_code']
)

REQUEST_DURATION = Histogram(
    'performance_api_request_duration_seconds',
    'API request duration in seconds',
    ['method', 'endpoint']
)

FILES_PROCESSED = Counter(
    'performance_files_processed_total',
    'Total files processed',
    ['status']
)

EMPLOYEES_FLAGGED = Counter(
    'performance_employees_flagged_total',
    'Total employees flagged for review',
    ['department', 'severity']
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    logger.info("Starting Employee Performance Monitoring Platform", version=settings.app_version)
    
    # Create database tables
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created/verified")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Employee Performance Monitoring Platform")


# Create FastAPI application
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Production-grade Employee Performance Analytics System for Tata Motors",
    openapi_url="/api/v1/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=settings.cors_allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add trusted host middleware for security
if settings.environment == "production":
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["*.company.com", "localhost", "127.0.0.1"]
    )


@app.middleware("http")
async def add_correlation_id(request: Request, call_next):
    """Add correlation ID to all requests for tracing."""
    correlation_id = str(uuid.uuid4())
    request.state.correlation_id = correlation_id
    
    # Add to response headers
    response = await call_next(request)
    response.headers["X-Correlation-ID"] = correlation_id
    
    return response


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all requests with structured logging."""
    start_time = time.time()
    
    # Extract request info
    method = request.method
    url = str(request.url)
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    correlation_id = getattr(request.state, "correlation_id", "unknown")
    
    # Log request start
    logger.info(
        "Request started",
        method=method,
        url=url,
        client_ip=client_ip,
        user_agent=user_agent,
        correlation_id=correlation_id,
    )
    
    # Process request
    response = await call_next(request)
    
    # Calculate duration
    duration = time.time() - start_time
    
    # Extract endpoint for metrics
    endpoint = request.url.path
    status_code = response.status_code
    
    # Update Prometheus metrics
    REQUEST_COUNT.labels(method=method, endpoint=endpoint, status_code=status_code).inc()
    REQUEST_DURATION.labels(method=method, endpoint=endpoint).observe(duration)
    
    # Log request completion
    logger.info(
        "Request completed",
        method=method,
        url=url,
        status_code=status_code,
        duration=duration,
        correlation_id=correlation_id,
    )
    
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler with structured logging."""
    correlation_id = getattr(request.state, "correlation_id", "unknown")
    
    logger.error(
        "Unhandled exception",
        exc_info=exc,
        correlation_id=correlation_id,
        method=request.method,
        url=str(request.url),
    )
    
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "correlation_id": correlation_id,
            "message": "An unexpected error occurred. Please contact support if the issue persists."
        }
    )


# Health check endpoints
@app.get("/health")
async def health_check():
    """Basic health check endpoint."""
    return {"status": "healthy", "version": settings.app_version}


@app.get("/health/db")
async def database_health_check():
    """Database health check endpoint."""
    try:
        from app.core.database import SessionLocal
        from sqlalchemy import text
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        logger.error("Database health check failed", exc_info=e)
        return JSONResponse(
            status_code=503,
            content={"status": "unhealthy", "database": "disconnected", "error": str(e)}
        )


@app.get("/health/storage")
async def storage_health_check():
    """S3/MinIO storage health check endpoint."""
    try:
        # TODO: Implement S3 health check
        return {"status": "healthy", "storage": "connected"}
    except Exception as e:
        logger.error("Storage health check failed", exc_info=e)
        return JSONResponse(
            status_code=503,
            content={"status": "unhealthy", "storage": "disconnected", "error": str(e)}
        )


# Prometheus metrics endpoint
@app.get("/metrics")
async def metrics():
    """Prometheus metrics endpoint."""
    if not settings.prometheus_enabled:
        return JSONResponse(
            status_code=404,
            content={"error": "Metrics endpoint disabled"}
        )
    
    return Response(
        generate_latest(),
        media_type=CONTENT_TYPE_LATEST
    )


# Include API routes
app.include_router(api_router, prefix="/api/v1")


# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "docs_url": "/docs",
        "health_url": "/health",
        "api_prefix": "/api/v1",
        "legal_notice": "THIS TOOL IS AN ADVISORY/ANALYTICAL SYSTEM. HR and Legal approvals are required before any disciplinary action."
    }
