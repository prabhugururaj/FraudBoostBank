from fastapi import HTTPException
from pydantic import BaseModel, Field, validator
from typing import Dict, Any, List, Optional
from datetime import datetime
import pandas as pd
import numpy as np
import requests
import joblib
import pickle
import time
import os
import gc
import uuid
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression, SGDClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.tree import DecisionTreeClassifier
from geopy.distance import geodesic
import warnings
warnings.filterwarnings('ignore')

# APScheduler imports
from apscheduler.schedulers.background import BackgroundScheduler

# Job storage
job_store = {}

# Initialize scheduler
scheduler = BackgroundScheduler()
scheduler.start()

# Pydantic models for retraining API
class RetrainRequest(BaseModel):
    model_type: str = Field(..., description="Type of model to train (random_forest, logistic_regression, sgd_classifier, catboost, xgboost, lgbm)")
    continuous_learning: bool = Field(default=True, description="Use continuous learning if existing model exists")
    batch_size: Optional[int] = Field(default=1000, description="Batch size for incremental learning")
    
    @validator('model_type')
    def validate_model_type(cls, v):
        supported_models = ["random_forest", "logistic_regression", "sgd_classifier", "catboost", "xgboost", "lgbm"]
        if v not in supported_models:
            raise ValueError(f"Invalid model type. Supported models: {', '.join(supported_models)}")
        return v

# New scheduling models
class ScheduleRetrainRequest(BaseModel):
    model_type: str = Field(..., description="Type of model to train (random_forest, logistic_regression, sgd_classifier, catboost, xgboost, lgbm)")
    continuous_learning: bool = Field(default=True, description="Use continuous learning if existing model exists")
    batch_size: Optional[int] = Field(default=1000, description="Batch size for incremental learning")
    delay_seconds: Optional[int] = Field(default=0, description="Delay before starting job")
    
    @validator('model_type')
    def validate_model_type(cls, v):
        supported_models = ["random_forest", "logistic_regression", "sgd_classifier", "catboost", "xgboost", "lgbm"]
        if v not in supported_models:
            raise ValueError(f"Invalid model type. Supported models: {', '.join(supported_models)}")
        return v

class JobResponse(BaseModel):
    job_id: str
    status: str
    scheduled_at: datetime
    message: str

class EnhancedRetrainResponse(BaseModel):
    # Original fields
    status: str
    model_type: str
    records_used: int
    model_path: str
    training_time_seconds: float
    accuracy: Optional[float] = None
    f1_score: Optional[float] = None
    message: str
    learning_type: str
    existing_model_found: bool = False
    
    # Job-related fields
    job_id: str
    job_status: str
    scheduled_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None

class JobStatusResponse(BaseModel):
    job_id: str
    job_status: str
    scheduled_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    progress: Optional[str] = None
    result: Optional[EnhancedRetrainResponse] = None
    error_message: Optional[str] = None

class RetrainResponse(BaseModel):
    status: str
    model_type: str
    records_used: int
    model_path: str
    training_time_seconds: float
    accuracy: Optional[float] = None
    f1_score: Optional[float] = None
    message: str
    learning_type: str  # "incremental" or "full_retrain"
    existing_model_found: bool = False

# Backend API configuration
BACKEND_API_CONFIG = {
    "url": "http://10.4.41.22:8080/api/v1/transactions/ai",
    "headers": {
        'accept': 'application/json',
        'X-API-Key': 'aTE5YmSm4pnP1zySP79XmgIDrG6VbhOx'
    }
}

def fetch_all_transactions() -> List[Dict[str, Any]]:
    """
    Fetch all transactions from the backend API using pagination
    """
    all_transactions = []
    page_number = 1
    ## DEMO APP
    page_size = 3  # Reasonable page size for efficiency
    
    while True:
        try:
            params = {
                'pageNumber': page_number,
                'pageSize': page_size
            }
            
            response = requests.get(
                BACKEND_API_CONFIG["url"],
                headers=BACKEND_API_CONFIG["headers"],
                params=params,
                timeout=30
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to fetch transactions from backend API: {response.status_code} - {response.text}"
                )
            
            data = response.json()
            
            # Add transactions from current page
            all_transactions.extend(data.get('items', []))
            
            # Check if this is the last page
            if page_number >= data.get('pages', 1):
                break
                
            page_number += 1
            
        except requests.exceptions.RequestException as e:
            raise HTTPException(
                status_code=500,
                detail=f"Network error while fetching transactions: {str(e)}"
            )
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Error processing transaction data: {str(e)}"
            )
    
    return all_transactions

def preprocess_transactions(transactions: List[Dict[str, Any]]) -> tuple:
    """
    Preprocess transaction data for machine learning
    Returns: (X, y, encoders, scaler)
    """
    try:
        # Convert to DataFrame
        df = pd.DataFrame(transactions)
        # For demo app, convert some isFraud to 1 if all isFraud values are 0
        if df['isFraud'].sum() == 0:  # If no fraud cases exist
            # Safely set some records to fraud (only if they exist)
            if len(df) > 0:
                df.loc[0, 'isFraud'] = 1
            if len(df) > 2:
                df.loc[2, 'isFraud'] = 1
            if len(df) > 3:
                df.loc[3, 'isFraud'] = 1

        
        # Map field names from API response to expected format
        column_mapping = {
            'transDateTransTime': 'trans_date_trans_time',
            'ccNum': 'cc_num',
            'cityPop': 'city_pop',
            'unixTime': 'unix_time',
            'merchLat': 'merch_lat',
            'merchLong': 'merch_long',
            'merchZipcode': 'merch_zipcode',
            'isFraud': 'is_fraud'
        }
        
        df = df.rename(columns=column_mapping)
        
        # Handle missing values
        df['merch_zipcode'] = df['merch_zipcode'].fillna(0)
        
        # Parse datetime with flexible format to handle microseconds
        df['trans_date_trans_time'] = pd.to_datetime(df['trans_date_trans_time'], format='ISO8601')
        df['dob'] = pd.to_datetime(df['dob'], format='ISO8601')
        
        # Create time-based features
        df['trans_year'] = df['trans_date_trans_time'].dt.year
        df['trans_month'] = df['trans_date_trans_time'].dt.month
        df['trans_day'] = df['trans_date_trans_time'].dt.day
        df['trans_season'] = (df['trans_month'] % 12 // 3 + 1)
        df['trans_weekday'] = df['trans_date_trans_time'].dt.weekday
        df['trans_hour'] = df['trans_date_trans_time'].dt.hour
        df['trans_minute'] = df['trans_date_trans_time'].dt.minute
        df['trans_second'] = df['trans_date_trans_time'].dt.second
        
        # Calculate age
        df['card_holder_age'] = df['trans_year'] - df['dob'].dt.year
        
        # Calculate distance between cardholder and merchant
        df['distance'] = df.apply(
            lambda row: geodesic(
                (row['lat'], row['long']), 
                (row['merch_lat'], row['merch_long'])
            ).kilometers if pd.notna(row['lat']) and pd.notna(row['long']) 
                         and pd.notna(row['merch_lat']) and pd.notna(row['merch_long']) else 0,
            axis=1
        )
        
        # Select features for training
        categorical_features = ['cc_num', 'merchant', 'category', 'gender', 'job']
        numerical_features = [
            'amt', 'lat', 'long', 'city_pop', 'merch_lat', 'merch_long',
            'trans_year', 'trans_month', 'trans_day', 'trans_season',
            'trans_weekday', 'trans_hour', 'trans_minute', 'trans_second',
            'card_holder_age', 'distance'
        ]
        
        # Initialize encoders
        encoders = {}
        
        # Encode categorical features
        for col in categorical_features:
            le = LabelEncoder()
            df[col] = le.fit_transform(df[col].astype(str))
            encoders[col] = le
        
        # Prepare feature matrix
        feature_columns = categorical_features + numerical_features
        X = df[feature_columns]
        
        # Handle target variable
        y = df['is_fraud'].astype(int)
        
        # Scale numerical features
        scaler = StandardScaler()
        X[numerical_features] = scaler.fit_transform(X[numerical_features])
        
        return X, y, encoders, scaler
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error preprocessing transaction data: {str(e)}"
        )

def preprocess_transactions_with_existing(transactions: List[Dict[str, Any]], existing_encoders: dict, existing_scaler) -> tuple:
    """
    Preprocess transaction data using existing encoders and scaler for consistency
    Returns: (X, y)
    """
    try:
        # Convert to DataFrame
        df = pd.DataFrame(transactions)
        
        # Map field names from API response to expected format
        column_mapping = {
            'transDateTransTime': 'trans_date_trans_time',
            'ccNum': 'cc_num',
            'cityPop': 'city_pop',
            'unixTime': 'unix_time',
            'merchLat': 'merch_lat',
            'merchLong': 'merch_long',
            'merchZipcode': 'merch_zipcode',
            'isFraud': 'is_fraud'
        }
        
        df = df.rename(columns=column_mapping)
        
        # Handle missing values
        df['merch_zipcode'] = df['merch_zipcode'].fillna(0)
        
        # Parse datetime with flexible format to handle microseconds
        df['trans_date_trans_time'] = pd.to_datetime(df['trans_date_trans_time'], format='ISO8601')
        df['dob'] = pd.to_datetime(df['dob'], format='ISO8601')
        
        # Create time-based features
        df['trans_year'] = df['trans_date_trans_time'].dt.year
        df['trans_month'] = df['trans_date_trans_time'].dt.month
        df['trans_day'] = df['trans_date_trans_time'].dt.day
        df['trans_season'] = (df['trans_month'] % 12 // 3 + 1)
        df['trans_weekday'] = df['trans_date_trans_time'].dt.weekday
        df['trans_hour'] = df['trans_date_trans_time'].dt.hour
        df['trans_minute'] = df['trans_date_trans_time'].dt.minute
        df['trans_second'] = df['trans_date_trans_time'].dt.second
        
        # Calculate age
        df['card_holder_age'] = df['trans_year'] - df['dob'].dt.year
        
        # Calculate distance between cardholder and merchant
        df['distance'] = df.apply(
            lambda row: geodesic(
                (row['lat'], row['long']), 
                (row['merch_lat'], row['merch_long'])
            ).kilometers if pd.notna(row['lat']) and pd.notna(row['long']) 
                         and pd.notna(row['merch_lat']) and pd.notna(row['merch_long']) else 0,
            axis=1
        )
        
        # Select features for training
        categorical_features = ['cc_num', 'merchant', 'category', 'gender', 'job']
        numerical_features = [
            'amt', 'lat', 'long', 'city_pop', 'merch_lat', 'merch_long',
            'trans_year', 'trans_month', 'trans_day', 'trans_season',
            'trans_weekday', 'trans_hour', 'trans_minute', 'trans_second',
            'card_holder_age', 'distance'
        ]
        
        # Encode categorical features using existing encoders
        for col in categorical_features:
            if col in existing_encoders:
                try:
                    # Transform using existing encoder
                    df[col] = existing_encoders[col].transform(df[col].astype(str))
                except ValueError:
                    # Handle unknown categories by setting to 0 (unknown)
                    known_classes = set(existing_encoders[col].classes_)
                    df[col] = df[col].astype(str).apply(
                        lambda x: existing_encoders[col].transform([x])[0] if x in known_classes else 0
                    )
        
        # Prepare feature matrix
        feature_columns = categorical_features + numerical_features
        X = df[feature_columns]
        
        # Handle target variable
        y = df['is_fraud'].astype(int)
        
        # Scale numerical features using existing scaler
        X[numerical_features] = existing_scaler.transform(X[numerical_features])
        
        return X, y
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error preprocessing transaction data with existing encoders: {str(e)}"
        )

def load_existing_model(model_type: str) -> tuple:
    """
    Load existing model if it exists
    Returns: (model, encoders, scaler, exists)
    """
    try:
        models_dir = Path("models")
        model_filename = f"{model_type}_latest.pkl"
        model_path = models_dir / model_filename
        
        if model_path.exists():
            model_data = joblib.load(model_path)
            return (
                model_data.get('model'),
                model_data.get('encoders'),
                model_data.get('scaler'),
                True
            )
        else:
            return None, None, None, False
            
    except Exception as e:
        print(f"Warning: Could not load existing model: {str(e)}")
        return None, None, None, False

def supports_incremental_learning(model_type: str) -> bool:
    """
    Check if model type supports incremental learning
    """
    incremental_models = ["sgd_classifier", "catboost", "xgboost", "lgbm"]
    return model_type in incremental_models

def train_model(model_type: str, X, y, existing_model=None, continuous_learning=True, batch_size=1000) -> tuple:
    """
    Train the specified model type with continuous learning support
    Returns: (model, accuracy, f1_score, learning_type)
    """
    try:
        # Split data for evaluation
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        
        learning_type = "full_retrain"
        
        # Use existing model if available and continuous learning is enabled
        if existing_model is not None and continuous_learning and supports_incremental_learning(model_type):
            model = existing_model
            learning_type = "incremental"
            
            if model_type == "sgd_classifier":
                # SGD supports partial_fit for incremental learning
                # Train in batches
                for i in range(0, len(X_train), batch_size):
                    batch_X = X_train[i:i+batch_size]
                    batch_y = y_train[i:i+batch_size]
                    
                    # Get unique classes from this batch and previous training
                    classes = np.unique(np.concatenate([batch_y, [0, 1]]))  # Ensure both classes are present
                    model.partial_fit(batch_X, batch_y, classes=classes)
                    
            elif model_type == "catboost":
                from catboost import CatBoostClassifier, Pool
                # CatBoost supports incremental learning through continue_training
                train_pool = Pool(X_train, y_train)
                model.fit(train_pool, init_model=model)
                
            elif model_type == "xgboost":
                import xgboost as xgb
                # XGBoost supports incremental learning through xgb_model parameter
                dtrain = xgb.DMatrix(X_train, label=y_train)
                model = xgb.train(
                    model.get_params(),
                    dtrain,
                    xgb_model=model.get_booster(),
                    num_boost_round=50  # Additional rounds
                )
                
            elif model_type == "lgbm":
                import lightgbm as lgb
                # LightGBM supports incremental learning through init_model
                train_data = lgb.Dataset(X_train, label=y_train)
                model = lgb.train(
                    model.params,
                    train_data,
                    init_model=model,
                    num_boost_round=50,
                    valid_sets=[train_data],
                    callbacks=[lgb.log_evaluation(0)]  # Silent
                )
        else:
            # Initialize new model
            learning_type = "full_retrain"
            
            if model_type == "random_forest":
                model = RandomForestClassifier(
                    n_estimators=100,
                    max_depth=10,
                    random_state=42,
                    n_jobs=-1
                )
            elif model_type == "logistic_regression":
                model = LogisticRegression(
                    random_state=42,
                    max_iter=1000
                )
            elif model_type == "sgd_classifier":
                model = SGDClassifier(
                    random_state=42,
                    max_iter=1000,
                    tol=1e-3
                )
            elif model_type == "catboost":
                from catboost import CatBoostClassifier
                model = CatBoostClassifier(
                    iterations=100,
                    depth=6,
                    learning_rate=0.1,
                    random_seed=42,
                    verbose=False
                )
            elif model_type == "xgboost":
                import xgboost as xgb
                model = xgb.XGBClassifier(
                    n_estimators=100,
                    max_depth=6,
                    learning_rate=0.1,
                    random_state=42
                )
            elif model_type == "lgbm":
                import lightgbm as lgb
                model = lgb.LGBMClassifier(
                    n_estimators=100,
                    max_depth=6,
                    learning_rate=0.1,
                    random_state=42,
                    verbose=-1
                )
            else:
                raise ValueError(f"Unsupported model type: {model_type}")
            
            # Train new model
            if model_type == "sgd_classifier":
                # Train SGD in batches even for new model
                classes = np.unique(y_train)
                for i in range(0, len(X_train), batch_size):
                    batch_X = X_train[i:i+batch_size]
                    batch_y = y_train[i:i+batch_size]
                    
                    if i == 0:
                        model.partial_fit(batch_X, batch_y, classes=classes)
                    else:
                        model.partial_fit(batch_X, batch_y)
            else:
                model.fit(X_train, y_train)
        
        # Evaluate model
        if hasattr(model, 'predict'):
            y_pred = model.predict(X_test)
        else:  # For XGBoost/LightGBM booster objects
            import xgboost as xgb
            import lightgbm as lgb
            
            if model_type == "xgboost":
                dtest = xgb.DMatrix(X_test)
                y_pred_proba = model.predict(dtest)
                y_pred = (y_pred_proba > 0.5).astype(int)
            elif model_type == "lgbm":
                y_pred_proba = model.predict(X_test)
                y_pred = (y_pred_proba > 0.5).astype(int)
        
        accuracy = accuracy_score(y_test, y_pred)
        f1 = f1_score(y_test, y_pred, average='binary')
        
        return model, accuracy, f1, learning_type
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error training model: {str(e)}"
        )

def save_model(model, encoders, scaler, model_type: str) -> str:
    """
    Save the trained model, encoders, and scaler to disk
    Returns: model file path
    """
    try:
        # Create models directory if it doesn't exist
        models_dir = Path("models")
        models_dir.mkdir(exist_ok=True)
        
        # Save model
        model_filename = f"{model_type}_latest.pkl"
        model_path = models_dir / model_filename
        
        # Save model and preprocessing objects together
        model_data = {
            'model': model,
            'encoders': encoders,
            'scaler': scaler,
            'model_type': model_type,
            'created_at': datetime.now().isoformat()
        }
        
        joblib.dump(model_data, model_path)
        
        return str(model_path)
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error saving model: {str(e)}"
        )

async def retrain_model(request: RetrainRequest) -> RetrainResponse:
    """
    Main retraining function that orchestrates the entire process with continuous learning support
    """
    start_time = time.time()
    
    try:
        # Step 1: Load existing model if continuous learning is enabled
        existing_model = None
        existing_encoders = None
        existing_scaler = None
        existing_model_found = False
        
        if request.continuous_learning:
            print(f"Checking for existing {request.model_type} model...")
            existing_model, existing_encoders, existing_scaler, existing_model_found = load_existing_model(request.model_type)
            
            if existing_model_found:
                print(f"Found existing {request.model_type} model. Will use continuous learning.")
            else:
                print(f"No existing {request.model_type} model found. Will train from scratch.")
        
        # Step 2: Fetch all transactions
        print(f"Fetching transactions from backend API...")
        transactions = fetch_all_transactions()
        
        if not transactions:
            raise HTTPException(
                status_code=400,
                detail="No transactions found in backend API"
            )
        
        print(f"Fetched {len(transactions)} transactions")
        
        # Step 3: Preprocess data
        print(f"Preprocessing transaction data...")
        
        # Use existing encoders and scaler if available for consistency
        if existing_model_found and existing_encoders and existing_scaler:
            print("Using existing encoders and scaler for consistency...")
            X, y = preprocess_transactions_with_existing(transactions, existing_encoders, existing_scaler)
        else:
            X, y, encoders, scaler = preprocess_transactions(transactions)
            # Use new encoders/scaler if no existing ones
            if not existing_model_found:
                existing_encoders, existing_scaler = encoders, scaler
        
        print(f"Preprocessed {len(X)} records with {X.shape[1]} features")
        
        # Step 4: Train model with continuous learning
        print(f"Training {request.model_type} model...")
        if existing_model_found and request.continuous_learning:
            print(f"Using continuous learning approach...")
        
        model, accuracy, f1, learning_type = train_model(
            request.model_type, 
            X, y, 
            existing_model=existing_model,
            continuous_learning=request.continuous_learning,
            batch_size=request.batch_size
        )
        
        print(f"Model training completed with accuracy: {accuracy:.4f}, F1-score: {f1:.4f} ({learning_type})")
        
        # Step 5: Save model
        print(f"Saving model to disk...")
        model_path = save_model(model, existing_encoders, existing_scaler, request.model_type)
        
        training_time = time.time() - start_time
        
        learning_message = (
            f"Model {request.model_type} updated using continuous learning with {len(transactions)} new records"
            if learning_type == "incremental"
            else f"Model {request.model_type} retrained from scratch with {len(transactions)} records"
        )
        
        return RetrainResponse(
            status="success",
            model_type=request.model_type,
            records_used=len(transactions),
            model_path=model_path,
            training_time_seconds=round(training_time, 2),
            accuracy=round(accuracy, 4),
            f1_score=round(f1, 4),
            learning_type=learning_type,
            existing_model_found=existing_model_found,
            message=learning_message
        )
        
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error during retraining: {str(e)}"
        )

# Scheduler functions
def update_job_progress(job_id: str, progress: str):
    """Update job progress in the job store"""
    if job_id in job_store:
        job_store[job_id]["progress"] = progress

def execute_retrain_job(job_id: str, request_data: dict):
    """Execute the retraining job in background"""
    try:
        # Update job status to running
        job_store[job_id]["job_status"] = "running"
        job_store[job_id]["started_at"] = datetime.now()
        
        # Convert dict back to RetrainRequest
        retrain_request = RetrainRequest(**request_data)
        
        start_time = time.time()
        
        # Step 1: Load existing model if continuous learning is enabled
        update_job_progress(job_id, "Loading existing model...")
        existing_model = None
        existing_encoders = None
        existing_scaler = None
        existing_model_found = False
        
        if retrain_request.continuous_learning:
            existing_model, existing_encoders, existing_scaler, existing_model_found = load_existing_model(retrain_request.model_type)
        
        # Step 2: Fetch all transactions
        update_job_progress(job_id, "Fetching transactions from backend API...")
        transactions = fetch_all_transactions()
        
        if not transactions:
            raise Exception("No transactions found in backend API")
        
        # Step 3: Preprocess data
        update_job_progress(job_id, "Preprocessing transaction data...")
        
        if existing_model_found and existing_encoders and existing_scaler:
            X, y = preprocess_transactions_with_existing(transactions, existing_encoders, existing_scaler)
        else:
            X, y, encoders, scaler = preprocess_transactions(transactions)
            if not existing_model_found:
                existing_encoders, existing_scaler = encoders, scaler
        
        # Step 4: Train model
        update_job_progress(job_id, f"Training {retrain_request.model_type} model...")
        model, accuracy, f1, learning_type = train_model(
            retrain_request.model_type, 
            X, y, 
            existing_model=existing_model,
            continuous_learning=retrain_request.continuous_learning,
            batch_size=retrain_request.batch_size
        )
        
        # Step 5: Save model
        update_job_progress(job_id, "Saving model to disk...")
        model_path = save_model(model, existing_encoders, existing_scaler, retrain_request.model_type)
        
        training_time = time.time() - start_time
        
        learning_message = (
            f"Model {retrain_request.model_type} updated using continuous learning with {len(transactions)} new records"
            if learning_type == "incremental"
            else f"Model {retrain_request.model_type} retrained from scratch with {len(transactions)} records"
        )
        
        # Create result
        result = EnhancedRetrainResponse(
            status="success",
            model_type=retrain_request.model_type,
            records_used=len(transactions),
            model_path=model_path,
            training_time_seconds=round(training_time, 2),
            accuracy=round(accuracy, 4),
            f1_score=round(f1, 4),
            learning_type=learning_type,
            existing_model_found=existing_model_found,
            message=learning_message,
            job_id=job_id,
            job_status="completed",
            scheduled_at=job_store[job_id]["scheduled_at"],
            started_at=job_store[job_id]["started_at"],
            completed_at=datetime.now()
        )
        
        # Update job store with completion
        job_store[job_id]["job_status"] = "completed"
        job_store[job_id]["completed_at"] = datetime.now()
        job_store[job_id]["result"] = result
        job_store[job_id]["progress"] = "Completed successfully"
        
    except Exception as e:
        # Update job store with error
        job_store[job_id]["job_status"] = "failed"
        job_store[job_id]["completed_at"] = datetime.now()
        job_store[job_id]["error_message"] = str(e)
        job_store[job_id]["progress"] = f"Failed: {str(e)}"

async def schedule_retrain_job(request: ScheduleRetrainRequest) -> JobResponse:
    """Schedule a retraining job"""
    # Generate job ID
    job_id = str(uuid.uuid4())
    
    # Store job information
    scheduled_at = datetime.now()
    job_store[job_id] = {
        "job_id": job_id,
        "job_status": "scheduled",
        "request": request.dict(),
        "scheduled_at": scheduled_at,
        "started_at": None,
        "completed_at": None,
        "progress": "Job scheduled",
        "result": None,
        "error_message": None
    }
    
    # Schedule the job
    run_time = datetime.now().timestamp() + request.delay_seconds
    scheduler.add_job(
        execute_retrain_job,
        'date',
        run_date=datetime.fromtimestamp(run_time),
        args=[job_id, request.dict()],
        id=job_id
    )
    
    return JobResponse(
        job_id=job_id,
        status="scheduled",
        scheduled_at=scheduled_at,
        message=f"Retraining job for {request.model_type} scheduled successfully"
    )

async def get_job_status(job_id: str) -> JobStatusResponse:
    """Get job status and results"""
    if job_id not in job_store:
        raise HTTPException(
            status_code=404,
            detail=f"Job {job_id} not found"
        )
    
    job_data = job_store[job_id]
    
    return JobStatusResponse(
        job_id=job_id,
        job_status=job_data["job_status"],
        scheduled_at=job_data["scheduled_at"],
        started_at=job_data["started_at"],
        completed_at=job_data["completed_at"],
        progress=job_data["progress"],
        result=job_data["result"],
        error_message=job_data["error_message"]
    ) 