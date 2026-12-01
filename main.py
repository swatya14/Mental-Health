from pathlib import Path
from typing import Literal
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "Mental_Health_Model.pkl"

# Keep the original model artifact and expected input feature names.
try:
    model = joblib.load(MODEL_PATH)
except Exception as exc:
    raise RuntimeError(
        "Could not load Mental_Health_Model.pkl. Install the pinned dependencies "
        "from requirements.txt (especially scikit-learn==1.6.1)."
    ) from exc

TOP_COUNTRIES = {
    "India", "USA", "Canada", "Australia", "UK",
    "Germany", "Mexico", "Turkey", "France"
}

app = FastAPI(
    title="MindNest Mental Wellness API",
    description="Student wellness score prediction API. This is not a clinical diagnostic tool.",
    version="1.0.0",
)

class StudentData(BaseModel):
    age: int = Field(..., ge=10, le=100)
    gender: Literal["Male", "Female"]
    country: str = Field(..., min_length=1, max_length=100)
    academic_level: Literal["Undergraduate", "Graduate", "High School"]
    most_used_platform: Literal[
        "Facebook", "LinkedIn", "Instagram", "Snapchat", "Twitter",
        "YouTube", "TikTok", "LINE", "KakaoTalk", "VKontakte",
        "WhatsApp", "WeChat"
    ]
    purpose_of_use: Literal["Networking", "Education", "Entertainment", "News"]
    avg_daily_usage_hours: float = Field(..., ge=0, le=24)
    daily_unlocks: int = Field(..., ge=0)
    study_hours: float = Field(..., ge=0, le=24)
    physical_activity_hours: float = Field(..., ge=0, le=24)
    sleep_hours_per_night: float = Field(..., ge=0, le=24)
    stress_level: Literal["Medium", "Low", "Very High", "High"]

class PredictionResponse(BaseModel):
    predicted_mental_health_score: float

@app.get("/api/health")
def health_check():
    return {"status": "ok", "model_loaded": model is not None}

@app.post("/predict", response_model=PredictionResponse)
def predict(data: StudentData):
    country_group = data.country if data.country in TOP_COUNTRIES else "Other"

    input_row = pd.DataFrame([{
        "Age": data.age,
        "Gender": data.gender,
        "Country": data.country,
        "Academic_Level": data.academic_level,
        "Most_Used_Platform": data.most_used_platform,
        "Purpose_Of_Use": data.purpose_of_use,
        "Avg_Daily_Usage_Hours": data.avg_daily_usage_hours,
        "Daily_Unlocks": data.daily_unlocks,
        "Study_Hours": data.study_hours,
        "Physical_Activity_Hours": data.physical_activity_hours,
        "Sleep_Hours_Per_Night": data.sleep_hours_per_night,
        "Stress_Level": data.stress_level,
        "Grouped_country": country_group,
    }])

    try:
        prediction = float(model.predict(input_row)[0])
    except Exception as exc:
        # Keep internal exception details in server logs; return a safe API message.
        raise HTTPException(status_code=500, detail="The prediction model could not process these inputs.") from exc

    return PredictionResponse(predicted_mental_health_score=round(prediction, 2))

# Serve the website from the same origin as the API (no CORS configuration needed).
app.mount("/", StaticFiles(directory=BASE_DIR / "static", html=True), name="static")
