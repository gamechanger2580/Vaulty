"""
Vaulty Main FastAPI Application.

Entry point for the backend server.
Configures middleware, routes, exception handlers, and server lifecycle.
"""

import asyncio
import logging
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.database import init_db, close_db
from app.config import settings

# Import all routes
from app.api.routes.auth import router as auth_router
from app.api.routes.vault import router as vault_router
from app.api.routes.generator import router as generator_router


# Configure logging
logging.basicConfig(
    level=logging.INFO
    if not settings.debug
    else logging.DEBUG,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    stream=sys.stdout,
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.

    On startup: Initialize database tables.
    On shutdown: Clean up database connections.
    """
    # Startup
    logger.info(f"Starting Vaulty in {settings.app_env} mode...")
    await init_db()
    logger.info("Database tables initialized")

    try:
        yield
    finally:
        logger.info("Shutting down...")
        await close_db()
        logger.info("Database connections closed")


# Create FastAPI app
app = FastAPI(
    title=settings.app_name,
    description="Secure Password Manager - Vaulty",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Set-Cookie", "Cookie"],
    expose_headers=["Set-Cookie", "Authorization", "WWW-Authenticate"],
)


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler for unhandled errors."""
    logger.error(
        f"Unhandled exception: {exc}",
        exc_info=True,
        extra={"path": request.url.path},
    )
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Custom HTTP exception handler."""
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
    )


# Include routers
app.include_router(auth_router)
app.include_router(vault_router)
app.include_router(generator_router)


@app.get(
    "/health",
    summary="Health check endpoint",
    description="Simple health check for load balancers and monitoring.",
    tags=["Root"],
)
async def health_check():
    """Return health status."""
    return {
        "status": "healthy",
        "app": settings.app_name,
        "environment": settings.app_env,
    }


@app.get(
    "/",
    summary="Root endpoint",
    description="Root path returning basic app information.",
    tags=["Root"],
)
async def root():
    """Root path."""
    return {
        "message": f"Welcome to {settings.app_name}",
        "docs": "/docs",
        "api": "/api/v1",
    }