from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.crud import crud_trip
from app.schemas.trip import Trip, TripCreate
from app.models.user import User

router = APIRouter()

@router.post("/", response_model=Trip)
async def create_new_trip(
    *,
    db: AsyncSession = Depends(deps.get_db),
    trip_in: TripCreate,
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    trip = await crud_trip.create_trip(db, trip=trip_in, user_id=current_user.id)
    return trip

@router.get("/", response_model=List[Trip])
async def read_trips(
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    trips = await crud_trip.get_user_trips(db, user_id=current_user.id)
    return trips

@router.get("/{trip_id}", response_model=Trip)
async def read_trip(
    trip_id: int,
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    trip = await crud_trip.get_trip(db, trip_id=trip_id, user_id=current_user.id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip

@router.put("/{trip_id}/itinerary")
async def update_itinerary(
    trip_id: int,
    itinerary_data: dict,
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    trip = await crud_trip.get_trip(db, trip_id=trip_id, user_id=current_user.id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    updated_trip = await crud_trip.update_trip_itinerary(db, trip_id=trip_id, itinerary=itinerary_data)
    return updated_trip
