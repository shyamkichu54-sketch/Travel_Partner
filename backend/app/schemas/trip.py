from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class TripBase(BaseModel):
    destination: str
    starting_from: Optional[str] = None
    country: Optional[str] = None
    start_date: str
    end_date: str
    budget: str
    currency: str = "USD"
    travel_style: str
    interests: Optional[List[str]] = []

class TripCreate(TripBase):
    pass

class TripInDBBase(TripBase):
    id: int
    user_id: int
    itinerary: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True

class Trip(TripInDBBase):
    pass
