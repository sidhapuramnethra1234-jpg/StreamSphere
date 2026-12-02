from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional
import time

app = FastAPI(title="StreamSphere Analytics & Recommendation Service", version="1.0.0")

class WatchHistoryItem(BaseModel):
    user_id: int
    media_id: int
    progress_seconds: int
    completed: bool

class RecommendationResponse(BaseModel):
    user_id: int
    recommended_media_ids: List[int]
    fallback_used: bool

# In-memory watch history store for analytics simulation
watch_history_db = []

@app.get("/health", status_code=status.HTTP_200_OK)
def health_check():
    return {"status": "healthy", "service": "analytics_service", "timestamp": time.time()}

@app.post("/api/analytics/watch-history", status_code=status.HTTP_201_CREATED)
def record_watch_history(item: WatchHistoryItem):
    watch_history_db.append(item.dict())
    return {"success": True, "message": "Watch progress recorded successfully"}

@app.get("/api/recommendations/{user_id}", response_model=RecommendationResponse)
def get_recommendations(user_id: int):
    # Filter watch history for the user
    user_history = [h for h in watch_history_db if h["user_id"] == user_id]
    
    # Safe fallback for new users or users with empty watch history (Assessment 06 requirement)
    if not user_history:
        return RecommendationResponse(
            user_id=user_id,
            recommended_media_ids=[1, 2, 3], # Default trending fallback catalog
            fallback_used=True
        )
    
    # Personalized ranking based on history
    watched_ids = [h["media_id"] for h in user_history]
    personalized = [m_id for m_id in [10, 12, 15, 1, 2] if m_id not in watched_ids]
    
    return RecommendationResponse(
        user_id=user_id,
        recommended_media_ids=personalized[:3],
        fallback_used=False
    )