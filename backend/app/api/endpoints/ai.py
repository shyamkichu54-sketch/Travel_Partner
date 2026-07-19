from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Any

from app.api import deps
from app.models.user import User
from app.schemas.trip import TripCreate
from app.services.ai_service import stream_itinerary

router = APIRouter()

@router.post("/generate")
async def generate_itinerary(
    trip_in: TripCreate,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    # Convert TripCreate to dict for the prompt
    preferences = trip_in.dict()
    
    return StreamingResponse(
        stream_itinerary(preferences),
        media_type="text/event-stream"
    )
