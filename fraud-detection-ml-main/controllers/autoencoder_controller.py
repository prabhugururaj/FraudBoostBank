from fastapi import HTTPException, status
from pydantic import BaseModel, Field, validator
from typing import Dict, Any, List
from datetime import datetime
from geopy.distance import geodesic
import numpy as np
import pandas as pd
import pickle
import joblib
import time
import os
import gc
from pathlib import Path
import pytorch_lightning as pl
# PyTorch and PyTorch Lightning imports
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
from sklearn.preprocessing import StandardScaler
import joblib
from packaging import version
import sklearn
import shap
from controllers import schemas

# Required fields for transaction data
REQUIRED_FIELDS = [
    "trans_date_trans_time", "cc_num", "merchant", "category", "amt", "first", "last", "gender", "street",
    "city", "state", "zip", "lat", "long", "city_pop", "job", "dob", "trans_num",
    "unix_time", "merch_lat", "merch_long", "merch_zipcode"
]

# Pydantic models
class TransactionRequest(BaseModel):
    data: Dict[str, Any] = Field(..., description="Transaction data for inference")
    
    @validator('data')
    def validate_required_fields(cls, v):
        missing_fields = [field for field in REQUIRED_FIELDS if field not in v]
        if missing_fields:
            raise ValueError(f"Missing required fields: {missing_fields}")
        
        # Filter out extra fields, keep only required ones
        filtered_data = {field: v[field] for field in REQUIRED_FIELDS if field in v}
        return filtered_data

class InferenceResponse(BaseModel):
    label: Dict[str, float]
    duration_ms: float
    datetime: str
    model_name: str
    shap_explanation: Dict[str, Any]

class ModelInfo(BaseModel):
    id: str
    name: str
    type: str
    learning_method: str
    description: str
    status: str
    created_at: str
    last_updated: str
    is_active: bool
    memory_usage_mb: float = 0.0

class ModelStatusRequest(BaseModel):
    is_active: bool

class ModelStatusResponse(BaseModel):
    success: bool
    message: str
    is_active: bool
    memory_freed_mb: float = 0.0

# Autoencoder Model Class
class FraudAutoencoder(pl.LightningModule):
    def __init__(self, input_dim, encoding_dim=32, learning_rate=0.001, weight_decay=1e-5):
        super(FraudAutoencoder, self).__init__()
        
        self.save_hyperparameters()
        
        self.input_dim = input_dim
        self.encoding_dim = encoding_dim
        self.learning_rate = learning_rate
        self.weight_decay = weight_decay
        
        # Encoder
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, 128),
            nn.ReLU(),
            nn.BatchNorm1d(128),
            nn.Dropout(0.2),
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.BatchNorm1d(64),
            nn.Dropout(0.2),
            nn.Linear(64, encoding_dim),
            nn.ReLU()
        )
        
        # Decoder
        self.decoder = nn.Sequential(
            nn.Linear(encoding_dim, 64),
            nn.ReLU(),
            nn.BatchNorm1d(64),
            nn.Dropout(0.2),
            nn.Linear(64, 128),
            nn.ReLU(),
            nn.BatchNorm1d(128),
            nn.Dropout(0.2),
            nn.Linear(128, input_dim),
        )
        
    def forward(self, x):
        encoded = self.encoder(x)
        decoded = self.decoder(encoded)
        return decoded

# Global variables for model and encoders
model = None
encoders = None
scaler = None
is_model_active = False
model_last_updated = datetime.now().isoformat()

shap_explainer = None
shap_feature_order = None
shap_background_path = Path(os.getenv("ML_MODELS_DIR", Path(__file__).parent.parent / "ml_models")) / "mlp" / "models" / "shap_background_tensor.pt"


def get_model_memory_usage() -> float:
    """Estimate model memory usage in MB"""
    try:
        if model is None and encoders is None and scaler is None:
            return 0.0
        
        # Rough estimation
        model_size = 0.0
        encoders_size = 0.0
        scaler_size = 0.0
        
        if model is not None:
            # Estimate PyTorch model size
            model_size = 20.0  # Autoencoder models are typically smaller than gradient boosting models
            
        if encoders is not None:
            encoders_size = 10.0
            
        if scaler is not None:
            scaler_size = 5.0
            
        return model_size + encoders_size + scaler_size
    except Exception:
        return 0.0

def load_model_and_encoders():
    """Load the autoencoder model, label encoders, and scaler"""
    global model, encoders, scaler, is_model_active, model_last_updated, shap_explainer, shap_feature_order

    try:
        # Base path from environment
        models_base_path = Path(os.getenv("ML_MODELS_DIR", Path(__file__).parent.parent / "ml_models"))

        # Load model
        model_path = models_base_path / "autoencoder" / "models" / "autoencoder.ckpt"
        if not model_path.exists():
            raise FileNotFoundError(f"Model file not found: {model_path}")

        model = FraudAutoencoder.load_from_checkpoint(
            str(model_path),
            input_dim=21
        )
        model.to("cpu")
        model.eval()

        # Load encoders
        encoders_path = models_base_path / "autoencoder" / "models" / "label_encoders.pkl"
        if not encoders_path.exists():
            raise FileNotFoundError(f"Encoders file not found: {encoders_path}")
        encoders = joblib.load(encoders_path)

        # Load scaler
        scaler_path = models_base_path / "autoencoder" / "models" / "scaler.pkl"
        if not scaler_path.exists():
            raise FileNotFoundError(f"Scaler file not found: {scaler_path}")
        scaler = joblib.load(scaler_path)

        # Load SHAP background and initialize explainer
        background = torch.load(shap_background_path).cpu().numpy()

        def shap_model_fn(x_np):
            x_tensor = torch.FloatTensor(x_np)
            with torch.no_grad():
                recon = model(x_tensor).numpy()
                error = np.mean((x_np - recon) ** 2, axis=1, keepdims=True)
            return error

        shap_explainer = shap.KernelExplainer(shap_model_fn, background)

        shap_feature_order = [
            "cc_num", "merchant", "category", "amt", "gender", "lat", "long", "city_pop",
            "job", "merch_lat", "merch_long", "trans_year", "trans_month", "trans_day",
            "trans_season", "trans_weekday", "trans_hour", "trans_minute", "trans_second",
            "card_holder_age", "distance"
        ]

        is_model_active = True
        model_last_updated = datetime.now().isoformat()
        print("Model loaded successfully!")

    except Exception as e:
        raise RuntimeError(f"Failed to load model, encoders, or scaler: {str(e)}")

def explainer_fn(shap_explainer, sample_tensor, original_sample_dict, feature_names):
    """
    Generate SHAP explanation for total reconstruction error from an autoencoder.
    """

    # Ensure batch dimension
    if sample_tensor.dim() == 1:
        sample_tensor = sample_tensor.unsqueeze(0)

    # Convert to numpy
    sample_np = sample_tensor.cpu().numpy()

    # Compute SHAP values
    shap_values = shap_explainer.shap_values(sample_np)
    #print("shap_values", shap_values.shape)
    # For KernelExplainer, shap_values is a list with shape: [array(batch_size, num_features)]
    class_1_shap = shap_values[0, :, 0]  # shape: (21,)

    # Get base value
    base_value = shap_explainer.expected_value[0]

    explanation = {
        "class": 1,
        "base_value": float(base_value),
        "prediction": float(base_value + class_1_shap.sum()),
        "features": []
    }

    for name, shap_val in zip(feature_names, class_1_shap):
        explanation["features"].append({
            "feature": name,
            "value": str(original_sample_dict[name]),
            "shap_value": float(shap_val)
        })

    return explanation



def unload_model_and_encoders():
    """Unload model, encoders, and scaler to free memory"""
    global model, encoders, scaler, is_model_active
    
    memory_before = get_model_memory_usage()
    
    # Clear model, encoders, and scaler
    model = None
    encoders = None
    scaler = None
    is_model_active = False
    
    # Force garbage collection
    gc.collect()
    
    return memory_before

def preprocess_transaction(data: dict) -> np.ndarray:
    """
    Preprocess transaction data for autoencoder model inference
    Returns preprocessed data as numpy array ready for PyTorch model
    """
    try:
        # Parse date fields
        trans_dt = datetime.strptime(data["trans_date_trans_time"], "%Y-%m-%d %H:%M:%S")
        dob = datetime.strptime(data["dob"], "%Y-%m-%d")
        
        # Time features
        trans_year = trans_dt.year
        trans_month = trans_dt.month
        trans_day = trans_dt.day
        trans_season = trans_month % 12 // 3 + 1
        trans_weekday = trans_dt.weekday()
        trans_hour = trans_dt.hour
        trans_minute = trans_dt.minute
        trans_second = trans_dt.second

        # Age
        birth_year = dob.year
        card_holder_age = trans_year - birth_year

        # Distance
        point_a = (data["lat"], data["long"])
        point_b = (data["merch_lat"], data["merch_long"])
        distance = geodesic(point_a, point_b).kilometers

        # Select and transform relevant fields
        raw_features = {
            "cc_num": data["cc_num"],
            "merchant": data["merchant"],
            "category": data["category"],
            "amt": data["amt"],
            "gender": data["gender"],
            "lat": data["lat"],
            "long": data["long"],
            "city_pop": data["city_pop"],
            "job": data["job"],
            "merch_lat": data["merch_lat"],
            "merch_long": data["merch_long"],
            "trans_year": trans_year,
            "trans_month": trans_month,
            "trans_day": trans_day,
            "trans_season": trans_season,
            "trans_weekday": trans_weekday,
            "trans_hour": trans_hour,
            "trans_minute": trans_minute,
            "trans_second": trans_second,
            "card_holder_age": card_holder_age,
            "distance": distance
        }

        # Encode categorical fields
        for col in ["cc_num", "merchant", "category", "gender", "job"]:
            if col in encoders:
                try:
                    raw_features[col] = encoders[col].transform([raw_features[col]])[0]
                except ValueError:
                    # Handle unknown categories by using a default value
                    raw_features[col] = 0

        # Final ordering of feature values
        feature_order = [
            "cc_num", "merchant", "category", "amt", "gender", "lat", "long", "city_pop",
            "job", "merch_lat", "merch_long", "trans_year", "trans_month", "trans_day",
            "trans_season", "trans_weekday", "trans_hour", "trans_minute", "trans_second",
            "card_holder_age", "distance"
        ]
        
        # Convert to pandas DataFrame first for easier handling
        feature_df = pd.DataFrame([raw_features[key] for key in feature_order]).T
        feature_df.columns = feature_order
        
        # Ensure categorical features are integers
        cat_features = ['cc_num', 'merchant', 'category', 'gender', 'job']
        for col in cat_features:
            feature_df[col] = feature_df[col].astype(int)
        
        # Apply scaling
        feature_scaled = scaler.transform(feature_df.values)
        
        return feature_scaled
    
    except Exception as e:
        raise ValueError(f"Error in preprocessing: {str(e)}")

# Initialize model on startup
def initialize_mlp_model():
    """Initialize Autoencoder model, encoders, and scaler"""
    load_model_and_encoders()

def extract_original_values(data: dict) -> dict:
    trans_dt = datetime.strptime(data["trans_date_trans_time"], "%Y-%m-%d %H:%M:%S")
    dob = datetime.strptime(data["dob"], "%Y-%m-%d")

    return {
        "cc_num": data["cc_num"],
        "merchant": data["merchant"],
        "category": data["category"],
        "amt": data["amt"],
        "gender": data["gender"],
        "lat": data["lat"],
        "long": data["long"],
        "city_pop": data["city_pop"],
        "job": data["job"],
        "merch_lat": data["merch_lat"],
        "merch_long": data["merch_long"],
        "trans_year": trans_dt.year,
        "trans_month": trans_dt.month,
        "trans_day": trans_dt.day,
        "trans_season": trans_dt.month % 12 // 3 + 1,
        "trans_weekday": trans_dt.weekday(),
        "trans_hour": trans_dt.hour,
        "trans_minute": trans_dt.minute,
        "trans_second": trans_dt.second,
        "card_holder_age": trans_dt.year - dob.year,
        "distance": geodesic((data["lat"], data["long"]), (data["merch_lat"], data["merch_long"])).kilometers
    }

async def predict(request: schemas.InferenceRequest):
    """
    Perform inference on transaction data using autoencoder model
    """
    if not is_model_active or model is None or encoders is None or scaler is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Autoencoder model is not active or not loaded"
        )

    try:
        start_time = time.time()

        # Preprocess
        feature_array = preprocess_transaction(request)

        with torch.no_grad():
            x_tensor = torch.FloatTensor(feature_array).to("cpu")
            reconstructed_tensor = model(x_tensor)
            reconstruction_error = torch.mean((x_tensor - reconstructed_tensor) ** 2, dim=1)

        duration_ms = (time.time() - start_time) * 1000

        # SHAP Explanation
        try:
            original_values = extract_original_values(request)
            explanation = explainer_fn(shap_explainer, x_tensor, original_values, shap_feature_order)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to generate SHAP explanation: {str(e)}"
            )

        # Final Response
        response = InferenceResponse(
            label={"reconstruction_error": float(reconstruction_error.item())},
            duration_ms=duration_ms,
            datetime=datetime.now().isoformat(),
            model_name="autoencoder",
            shap_explanation=explanation
        )

        return response

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference failed: {str(e)}"
        )


async def activate_model(request: ModelStatusRequest):
    """
    Activate or deactivate the MLP model
    """
    global is_model_active, model_last_updated
    
    try:
        if request.is_active:
            # Activate model
            if not is_model_active or model is None:
                load_model_and_encoders()
                return ModelStatusResponse(
                    success=True,
                    message="Autoencoder model activated successfully",
                    is_active=True
                )
            else:
                return ModelStatusResponse(
                    success=True,
                    message="Autoencoder model is already active",
                    is_active=True
                )
        else:
            # Deactivate model
            if is_model_active:
                memory_freed = unload_model_and_encoders()
                model_last_updated = datetime.now().isoformat()
                return ModelStatusResponse(
                    success=True,
                    message="Autoencoder model deactivated and memory freed",
                    is_active=False,
                    memory_freed_mb=memory_freed
                )
            else:
                return ModelStatusResponse(
                    success=True,
                    message="Autoencoder model is already inactive",
                    is_active=False
                )
                
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to change model status: {str(e)}"
        )

async def get_model_info():
    """
    Get information about the autoencoder model
    """
    try:
        model_info = ModelInfo(
            id="autoencoder-fraud-detection-v1",
            name="Autoencoder Fraud Detection Model",
            type="Autoencoder",
            learning_method="Neural Network",
            description="Autoencoder model for fraud detection in financial transactions using PyTorch Lightning",
            status="active" if is_model_active else "inactive",
            created_at="2024-01-01T00:00:00Z",
            last_updated=model_last_updated,
            is_active=is_model_active,
            memory_usage_mb=get_model_memory_usage()
        )
        return [model_info]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get model info: {str(e)}"
        )

async def health_check():
    """
    Health check for autoencoder model endpoint
    """
    return {
        "status": "healthy" if is_model_active else "inactive",
        "model": "autoencoder",
        "is_active": is_model_active,
        "memory_usage_mb": get_model_memory_usage(),
        "timestamp": datetime.now().isoformat()
    }
