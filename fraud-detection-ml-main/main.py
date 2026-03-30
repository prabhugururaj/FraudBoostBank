from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from datetime import datetime
import uvicorn
import asyncio
import logging
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Import the main ML router
from routers.ml_router import ml_router
#initialize_all_models

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="ML Models Inference API",
    description="Unified FastAPI application for multiple ML model inference (CatBoost, LightGBM, XGBoost, MLP)",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# Include the ML router
app.include_router(ml_router, prefix="/api/v1/ai")

# # Global exception handler
# @app.exception_handler(Exception)
# async def global_exception_handler(request: Request, exc: Exception):
#     logger.error(f"Global exception handler caught: {exc}")
#     return JSONResponse(
#         status_code=500,
#         content={
#             "detail": "Internal server error",
#             "timestamp": datetime.now().isoformat(),
#             "path": str(request.url)
#         }
#     )

# # Root endpoint
# @app.get("/")
# async def root():
#     """
#     Root endpoint of the ML Models API
#     """
#     return {
#         "message": "Welcome to ML Models Inference API",
#         "description": "Unified API for fraud detection using multiple ML models",
#         "version": "1.0.0",
#         "available_models": ["catboost", "lgbm", "xgboost", "mlp", "resmlp", "autoencoder"],
#         "documentation": {
#             "swagger": "/docs",
#             "redoc": "/redoc"
#         },
#         "endpoints": {
#             "models_list": "/api/v1/ai/ml/models",
#             "memory_usage": "/api/v1/ai/ml/memory-usage",
#             "system_health": "/api/v1/ai/ml/health",
#             "unified_endpoints": {
#                 "inference": "/api/v1/ai/ml/inference",
#                 "info": "/api/v1/ai/ml/info?model_name={model_name}",
#                 "health": "/api/v1/ai/ml/health?model_name={model_name}",
#                 "activate": "/api/v1/ai/ml/activate"
#             },
#             "management": {
#                 "manage_all": "/api/v1/ai/ml/manage",
#                 "deactivate_all": "/api/v1/ai/ml/deactivate-all"
#             },
#             "training": {
#                 "retrain": "/api/v1/ai/ml/retrain"
#             }
#         },
#         "timestamp": datetime.now().isoformat()
#     }

# # Health check endpoint
# @app.get("/health")
# async def health_check():
#     """
#     Application health check endpoint
#     """
#     return {
#         "status": "healthy",
#         "message": "ML Models API is running",
#         "timestamp": datetime.now().isoformat(),
#         "service": "ml-models-api"
#     }

# # Status endpoint
# @app.get("/status")
# async def status():
#     """
#     Detailed status endpoint
#     """
#     return {
#         "application": "ML Models Inference API",
#         "status": "running",
#         "version": "1.0.0",
#         "architecture": "unified_endpoints",
#         "models": {
#             "catboost": "available",
#             "lgbm": "available", 
#             "xgboost": "available",
#             "mlp": "available",
#             "resmlp": "available",
#             "autoencoder": "available"
#         },
#         "unified_endpoints": {
#             "inference": "/api/v1/ai/ml/inference",
#             "info": "/api/v1/ai/ml/info?model_name={model_name}",
#             "health": "/api/v1/ai/ml/health?model_name={model_name}",
#             "activate": "/api/v1/ai/ml/activate"
#         },
#         "timestamp": datetime.now().isoformat()
#     }

# # Startup event
# @app.on_event("startup")
# async def startup_event():
#     """
#     Initialize all ML models on application startup
#     """
#     logger.info("Starting ML Models API...")
#     # try:
#     #     await initialize_all_models()
#     #     logger.info("All ML models loaded successfully")
#     # except Exception as e:
#     #     logger.error(f"Failed to initialize models: {e}")
#     #     raise e

# # Shutdown event
# @app.on_event("shutdown")
# async def shutdown_event():
#     """
#     Cleanup on application shutdown
#     """
#     logger.info("Shutting down ML Models API...")

# if __name__ == "__main__":
#     # Run the application with uvicorn
#     uvicorn.run(
#         "main:app",
#         host="0.0.0.0",
#         port=8084,
#         reload=True,
#         log_level="info"
#     ) 