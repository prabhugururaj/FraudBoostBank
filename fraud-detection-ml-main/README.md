# 🚀 ML Endpoints Guide

### 🛠️ Installation (Docker)

```bash
# Build the Docker image
docker build -t fraud-detection-api .

# Run the container
docker run -p 8000:8000 -v ${PWD}/ml_models:/app/ml_models --env-file .env fraud-detection-api
```

**`.env` file:**

```
#Where to save ml models
ML_MODELS_DIR=/app/ml_models
```

---

Use a simplified, dynamic API structure for CatBoost, LightGBM, and XGBoost models.

⚠️ **Note:** You **must activate** a model before using it for inference.

---

## 🔑 Core Endpoints

| Action             | Endpoint                              | Method |
| ------------------ | ------------------------------------- | ------ |
| **Activate Model** | `/api/v1/ai/ml/activate`              | POST   |
| Inference          | `/api/v1/ai/ml/inference`             | POST   |
| Get Model Info     | `/api/v1/ai/ml/info?model_name=...`   | GET    |
| Health Check       | `/api/v1/ai/ml/health?model_name=...` | GET    |

---

## ✅ Usage Flow

1. **Activate model** (required)
2. Perform **inference**
3. Use **info** and **health** as needed

---

## 🔧 Example: Activate & Infer

### 1. Activate Model

```bash
curl -X POST http://localhost:8000/api/v1/ai/ml/activate \
  -H "Content-Type: application/json" \
  -d '{"model_name": "catboost", "is_active": true}'
```

### 2. Inference

```bash
curl -X POST http://localhost:8000/api/v1/ai/ml/inference \
  -H "Content-Type: application/json" \
  -d '{
    "model_name": "catboost",
    "input_data": {
      "trans_date_trans_time": "2023-01-01 12:00:00",
      "cc_num": 1234567890123456,
      "merchant": "Test Merchant",
      "category": "grocery_pos",
      "amt": 50.00
      // ... other fields
    }
  }'
```

---

## 🧠 Supported Models

| Name     | Type              | Description     |
| -------- | ----------------- | --------------- |
| catboost | ml |  |
| lgbm     | ml |  |
| xgboost  | ml |  |

---

## ⚙️ Management Endpoints

* List all models: `GET /api/v1/ai/ml/models`
* Memory usage: `GET /api/v1/ai/ml/memory-usage`
* Deactivate all: `POST /api/v1/ai/ml/deactivate-all`

---

## 🧪 Errors

* **Model not active** → 503
* **Invalid model** → 422
* **Missing fields** → 422

---
