from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from datetime import datetime
from datetime import date
import asyncio

# Import the individual model controllers for accessing their functions
import controllers.catboost_controller as catboost_module
import controllers.lgbm_controller as lgbm_module
import controllers.xgboost_controller as xgboost_module
import controllers.mlp_controller as mlp_module
import controllers.resmlp_controller as resmlp_module
import controllers.autoencoder_controller as autoencoder_module
import controllers.retrain_controller as retrain_module

# Import Pydantic models from controllers
from controllers.catboost_controller import (
    TransactionRequest, InferenceResponse, ModelInfo, 
    ModelStatusRequest, ModelStatusResponse
)
from controllers.retrain_controller import (
    RetrainRequest, RetrainResponse, ScheduleRetrainRequest, 
    JobResponse, JobStatusResponse
)

from controllers import schemas

# Create the main ML router
ml_router = APIRouter(
    prefix="/ml",
    tags=["ml-models"],
    responses={404: {"description": "Not found"}},
)

# Available models mapping
AVAILABLE_MODELS = {
    "catboost": catboost_module,
    "lgbm": lgbm_module,
    "xgboost": xgboost_module,
    "mlp": mlp_module,
    "resmlp": resmlp_module,
    "autoencoder": autoencoder_module
}

# Enhanced request models for unified endpoints
from pydantic import BaseModel, Field, validator

class UnifiedInferenceRequest(BaseModel):
    model_name: str = Field(..., description="Name of the model to use (catboost, lgbm, xgboost, mlp, resmlp, autoencoder)")
    input_data: Dict[str, Any] = Field(..., description="Transaction data for inference")
    
    @validator('model_name')
    def validate_model_name(cls, v):
        if v not in AVAILABLE_MODELS:
            raise ValueError(f"Invalid model name. Available models: {', '.join(AVAILABLE_MODELS.keys())}")
        return v
    
    @validator('input_data')
    def validate_required_fields(cls, v):
        # Use the same validation as TransactionRequest
        REQUIRED_FIELDS = [
            "trans_date_trans_time", "cc_num", "merchant", "category", "amt", "first", "last", "gender", "street",
            "city", "state", "zip", "lat", "long", "city_pop", "job", "dob", "trans_num",
            "unix_time", "merch_lat", "merch_long", "merch_zipcode"
        ]
        missing_fields = [field for field in REQUIRED_FIELDS if field not in v]
        if missing_fields:
            raise ValueError(f"Missing required fields: {missing_fields}")
        
        # Filter out extra fields, keep only required ones
        filtered_data = {field: v[field] for field in REQUIRED_FIELDS if field in v}
        return filtered_data

class UnifiedActivationRequest(BaseModel):
    model_name: str = Field(..., description="Name of the model to manage (catboost, lgbm, xgboost, mlp, resmlp, autoencoder)")
    is_active: bool = Field(..., description="Whether to activate or deactivate the model")
    
    @validator('model_name')
    def validate_model_name(cls, v):
        if v not in AVAILABLE_MODELS:
            raise ValueError(f"Invalid model name. Available models: {', '.join(AVAILABLE_MODELS.keys())}")
        return v

class SystemModelStatus(BaseModel):
    catboost: bool
    lgbm: bool
    xgboost: bool
    mlp: bool
    resmlp: bool
    autoencoder: bool
    
class SystemModelResponse(BaseModel):
    success: bool
    message: str
    models_status: SystemModelStatus
    total_memory_usage_mb: float
    memory_freed_mb: float = 0.0

class MemoryUsageResponse(BaseModel):
    catboost_mb: float
    lgbm_mb: float
    xgboost_mb: float
    mlp_mb: float
    resmlp_mb: float
    autoencoder_mb: float
    total_mb: float
    active_models: List[str]

# Helper functions
def get_model_module(model_name: str):
    """Get the appropriate model module"""
    if model_name not in AVAILABLE_MODELS:
        raise ValueError(f"Invalid model name: {model_name}")
    return AVAILABLE_MODELS[model_name]

def get_model_status(model_name: str) -> bool:
    """Get model active status"""
    module = get_model_module(model_name)
    return module.is_model_active

def get_model_memory(model_name: str) -> float:
    """Get model memory usage"""
    module = get_model_module(model_name)
    return module.get_model_memory_usage()


# Gracefully load models (skip if model files are missing)
import logging
_logger = logging.getLogger(__name__)

for _name, _mod in AVAILABLE_MODELS.items():
    try:
        _mod.load_model_and_encoders()
        _logger.info(f"✓ {_name} model loaded successfully")
    except Exception as _e:
        _logger.warning(f"✗ {_name} model not loaded (skipped): {_e}")

@ml_router.post("/catboost")
async def catboost_infer(request: schemas.InferenceRequest):
    try:
        response = await catboost_module.predict(request.dict())
        return response
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Inference failed: {str(e)}"
        )
    
@ml_router.post("/lgbm")
async def lgbm_infer(request: schemas.InferenceRequest):
    try:
        response = await lgbm_module.predict(request.dict())
        return response
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Inference failed: {str(e)}"
        )
    
@ml_router.post("/xgboost")
async def xgboost_infer(request: schemas.InferenceRequest):
    try:
        response = await xgboost_module.predict(request.dict())
        return response
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Inference failed: {str(e)}"
        )
    
@ml_router.post("/mlp")
async def mlp_infer(request: schemas.InferenceRequest):
    try:
        response = await mlp_module.predict(request.dict())
        return response
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Inference failed: {str(e)}"
        )
    
@ml_router.post("/resmlp")
async def resmlp_infer(request: schemas.InferenceRequest):
    try:
        response = await resmlp_module.predict(request.dict())
        return response
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Inference failed: {str(e)}"
        )
    
@ml_router.post("/autoencoder")
async def autoencoder_infer(request: schemas.InferenceRequest):
    try:
        response = await autoencoder_module.predict(request.dict())
        return response
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Inference failed: {str(e)}"
        )

    



# UNIFIED ENDPOINTS
if False:
    @ml_router.post("/inference", response_model=InferenceResponse)
    async def unified_inference(request: UnifiedInferenceRequest):
        """
        Unified inference endpoint that handles any model dynamically
        """
        try:
            module = get_model_module(request.model_name)
            
            # Create TransactionRequest for the specific model
            transaction_request = TransactionRequest(data=request.input_data)
            
            # Call the actual predict function from the controller module
            response = await module.predict(transaction_request)
            
            # Update the model name in the response
            response.model_name = request.model_name
            
            return response
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Inference failed for {request.model_name}: {str(e)}"
            )

    @ml_router.get("/info", response_model=List[ModelInfo])
    async def unified_info(model_name: str = Query(..., description="Name of the model (catboost, lgbm, xgboost, mlp, resmlp)")):
        """
        Unified model info endpoint
        """
        try:
            if model_name not in AVAILABLE_MODELS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid model name. Available models: {', '.join(AVAILABLE_MODELS.keys())}"
                )
            
            module = get_model_module(model_name)
            
            # Model-specific info
            model_descriptions = {
                "catboost": "CatBoost model for fraud detection in financial transactions",
                "lgbm": "LightGBM model for fraud detection in financial transactions", 
                "xgboost": "XGBoost model for fraud detection in financial transactions",
                "mlp": "Multi-Layer Perceptron model for fraud detection in financial transactions using PyTorch Lightning",
                "resmlp": "Residual Multi-Layer Perceptron model for fraud detection in financial transactions using PyTorch Lightning",
                "autoencoder": "Autoencoder model for fraud detection in financial transactions using PyTorch Lightning"
            }
            
            model_types = {
                "catboost": "CatBoost",
                "lgbm": "LGBM",
                "xgboost": "XGBoost",
                "mlp": "MLP",
                "resmlp": "ResMLP",
                "autoencoder": "Autoencoder"
            }
            
            model_info = ModelInfo(
                id=f"{model_name}-fraud-detection-v1",
                name=f"{model_types[model_name]} Fraud Detection Model",
                type=model_types[model_name],
                learning_method="Gradient Boosting" if model_name != "mlp" else "Neural Network",
                description=model_descriptions[model_name],
                status="active" if module.is_model_active else "inactive",
                created_at="2024-01-01T00:00:00Z",
                last_updated=module.model_last_updated,
                is_active=module.is_model_active,
                memory_usage_mb=module.get_model_memory_usage()
            )
            return [model_info]
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to get model info for {model_name}: {str(e)}"
            )

    @ml_router.get("/health")
    async def unified_health(model_name: str = Query(..., description="Name of the model (catboost, lgbm, xgboost, mlp, resmlp, autoencoder)")):
        """
        Unified health check endpoint
        """
        try:
            if model_name not in AVAILABLE_MODELS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid model name. Available models: {', '.join(AVAILABLE_MODELS.keys())}"
                )
            
            module = get_model_module(model_name)
            
            return {
                "status": "healthy" if module.is_model_active else "inactive",
                "model": model_name,
                "is_active": module.is_model_active,
                "memory_usage_mb": module.get_model_memory_usage(),
                "timestamp": datetime.now().isoformat()
            }
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Health check failed for {model_name}: {str(e)}"
            )

    @ml_router.post("/activate", response_model=ModelStatusResponse)
    async def unified_activate(request: UnifiedActivationRequest):
        """
        Unified model activation endpoint
        """
        try:
            module = get_model_module(request.model_name)
            
            if request.is_active:
                # Activate model
                if not module.is_model_active or module.model is None:
                    module.load_model_and_encoders()
                    return ModelStatusResponse(
                        success=True,
                        message=f"{request.model_name} model activated successfully",
                        is_active=True
                    )
                else:
                    return ModelStatusResponse(
                        success=True,
                        message=f"{request.model_name} model is already active",
                        is_active=True
                    )
            else:
                # Deactivate model
                if module.is_model_active:
                    memory_freed = module.unload_model_and_encoders()
                    module.model_last_updated = datetime.now().isoformat()
                    return ModelStatusResponse(
                        success=True,
                        message=f"{request.model_name} model deactivated and memory freed",
                        is_active=False,
                        memory_freed_mb=memory_freed
                    )
                else:
                    return ModelStatusResponse(
                        success=True,
                        message=f"{request.model_name} model is already inactive",
                        is_active=False
                    )
                    
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to change {request.model_name} model status: {str(e)}"
            )

    # LEGACY SUPPORT AND MANAGEMENT ENDPOINTS

    @ml_router.get("/", tags=["ml-models"])
    async def ml_root():
        """
        Root endpoint for the ML models API
        """
        return {
            "message": "ML Models API",
            "description": "FastAPI-based ML inference API for fraud detection models",
            "version": "1.0.0",
            "available_models": list(AVAILABLE_MODELS.keys()),
            "unified_endpoints": {
                "inference": "/api/v1/ai/ml/inference",
                "info": "/api/v1/ai/ml/info?model_name={model_name}",
                "health": "/api/v1/ai/ml/health?model_name={model_name}",
                "activate": "/api/v1/ai/ml/activate"
            },
            "timestamp": datetime.now().isoformat()
        }

    @ml_router.get("/models", tags=["ml-models"])
    async def list_available_models():
        """
        List all available ML models with their current status
        """
        models = []
        for model_name in AVAILABLE_MODELS.keys():
            module = AVAILABLE_MODELS[model_name]
            models.append({
                "name": model_name,
                "description": f"{model_name.upper()} model for fraud detection",
                "is_active": module.is_model_active,
                "memory_usage_mb": module.get_model_memory_usage(),
                "unified_endpoints": {
                    "inference": "/api/v1/ai/ml/inference",
                    "info": f"/api/v1/ai/ml/info?model_name={model_name}",
                    "health": f"/api/v1/ai/ml/health?model_name={model_name}",
                    "activate": "/api/v1/ai/ml/activate"
                }
            })
        
        return {
            "models": models,
            "timestamp": datetime.now().isoformat()
        }

    @ml_router.get("/memory-usage", response_model=MemoryUsageResponse, tags=["ml-models"])
    async def get_memory_usage():
        """
        Get memory usage information for all models
        """
        catboost_mem = get_model_memory("catboost")
        lgbm_mem = get_model_memory("lgbm")
        xgboost_mem = get_model_memory("xgboost")
        mlp_mem = get_model_memory("mlp")
        resmlp_mem = get_model_memory("resmlp")
        autoencoder_mem = get_model_memory("autoencoder")
        active_models = []
        for model_name in AVAILABLE_MODELS.keys():
            if get_model_status(model_name):
                active_models.append(model_name)
        
        return MemoryUsageResponse(
            catboost_mb=catboost_mem,
            lgbm_mb=lgbm_mem,
            xgboost_mb=xgboost_mem,
            mlp_mb=mlp_mem,
            resmlp_mb=resmlp_mem,
            autoencoder_mb=autoencoder_mem,
            total_mb=catboost_mem + lgbm_mem + xgboost_mem + mlp_mem + resmlp_mem + autoencoder_mem,
            active_models=active_models
        )

    @ml_router.post("/manage", response_model=SystemModelResponse, tags=["ml-models"])
    async def manage_all_models(request: SystemModelStatus):
        """
        Manage all models at once - activate or deactivate based on the request
        """
        try:
            memory_freed = 0.0
            
            # Handle each model
            for model_name, should_activate in request.dict().items():
                module = AVAILABLE_MODELS[model_name]
                
                if should_activate and not module.is_model_active:
                    module.load_model_and_encoders()
                elif not should_activate and module.is_model_active:
                    memory_freed += module.unload_model_and_encoders()
            
            current_status = SystemModelStatus(
                catboost=get_model_status("catboost"),
                lgbm=get_model_status("lgbm"),
                xgboost=get_model_status("xgboost"),
                mlp=get_model_status("mlp"),
                resmlp=get_model_status("resmlp"),
                autoencoder=get_model_status("autoencoder")
            )
            
            total_memory = sum(get_model_memory(name) for name in AVAILABLE_MODELS.keys())
            
            return SystemModelResponse(
                success=True,
                message="Models managed successfully",
                models_status=current_status,
                total_memory_usage_mb=total_memory,
                memory_freed_mb=memory_freed
            )
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to manage models: {str(e)}"
            )

    @ml_router.post("/deactivate-all", response_model=SystemModelResponse, tags=["ml-models"])
    async def deactivate_all_models():
        """
        Deactivate all models and free memory
        """
        try:
            memory_freed = 0.0
            
            for model_name, module in AVAILABLE_MODELS.items():
                if module.is_model_active:
                    memory_freed += module.unload_model_and_encoders()
            
            current_status = SystemModelStatus(
                catboost=False,
                lgbm=False,
                xgboost=False,
                mlp=False,
                resmlp=False,
                autoencoder=False
            )
            
            return SystemModelResponse(
                success=True,
                message="All models deactivated successfully",
                models_status=current_status,
                total_memory_usage_mb=0.0,
                memory_freed_mb=memory_freed
            )
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to deactivate models: {str(e)}"
            )

    @ml_router.get("/health", tags=["ml-models"])
    async def ml_health_check():
        """
        Overall ML system health check
        """
        try:
            models_status = {}
            total_memory = 0.0
            active_count = 0
            
            for model_name, module in AVAILABLE_MODELS.items():
                is_active = module.is_model_active
                memory_usage = module.get_model_memory_usage()
                
                models_status[model_name] = {
                    "is_active": is_active,
                    "memory_usage_mb": memory_usage
                }
                
                total_memory += memory_usage
                if is_active:
                    active_count += 1
            
            return {
                "status": "healthy",
                "message": "ML system is operational",
                "models_status": models_status,
                "active_models_count": active_count,
                "total_models_count": len(AVAILABLE_MODELS),
                "total_memory_usage_mb": total_memory,
                "timestamp": datetime.now().isoformat()
            }
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Health check failed: {str(e)}"
            )

    # Model retraining endpoint
    @ml_router.post("/retrain", response_model=RetrainResponse, tags=["ml-models"])
    async def retrain_model_endpoint(request: RetrainRequest):
        """
        Retrain a model using fresh transaction data from the backend API
        
        This endpoint:
        1. Fetches all transactions from the backend API using pagination
        2. Preprocesses the data for machine learning
        3. Trains the specified model type
        4. Saves the trained model to disk
        5. Returns training results and model information
        """
        try:
            response = await retrain_module.retrain_model(request)
            return response
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Retraining failed: {str(e)}"
            )

    # Model retraining scheduler endpoints
    @ml_router.post("/retrain/schedule", response_model=JobResponse, tags=["ml-models"])
    async def schedule_retrain_job_endpoint(request: ScheduleRetrainRequest):
        """
        Schedule a model retraining job to run asynchronously
        
        This endpoint:
        1. Creates a unique job ID
        2. Schedules the retraining job to run in the background
        3. Returns job information for tracking
        
        Use the job ID to check status and get results via /retrain/job/{job_id}
        """
        try:
            response = await retrain_module.schedule_retrain_job(request)
            return response
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to schedule retraining job: {str(e)}"
            )

    @ml_router.get("/retrain/job/{job_id}", response_model=JobStatusResponse, tags=["ml-models"])
    async def get_retrain_job_status(job_id: str):
        """
        Get the status and results of a scheduled retraining job
        
        Job statuses:
        - scheduled: Job is queued and waiting to run
        - running: Job is currently executing
        - completed: Job finished successfully (result will be available)
        - failed: Job encountered an error (error_message will be available)
        
        For completed jobs, the 'result' field contains the same data as the original /retrain endpoint
        """
        try:
            response = await retrain_module.get_job_status(job_id)
            return response
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to get job status: {str(e)}"
            )





# # Model initialization function
# async def initialize_all_models():
#     """
#     Initialize all ML models
#     """
#     try:
#         for model_name, module in AVAILABLE_MODELS.items():
#             try:
#                 module.load_model_and_encoders()
#                 print(f"✓ {model_name} model loaded successfully")
#             except Exception as e:
#                 print(f"✗ Failed to load {model_name} model: {e}")
#                 # Continue with other models even if one fails
#                 continue
#     except Exception as e:
#         print(f"Error during model initialization: {e}")
#         raise e 