from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.trip import Trip
from app.schemas.trip import TripCreate
import json

async def create_trip(db: AsyncSession, trip: TripCreate, user_id: int) -> Trip:
    db_trip = Trip(
        user_id=user_id,
        destination=trip.destination,
        starting_from=trip.starting_from,
        country=trip.country,
        start_date=trip.start_date,
        end_date=trip.end_date,
        budget=trip.budget,
        currency=trip.currency,
        travel_style=trip.travel_style,
        interests=trip.interests
    )
    db.add(db_trip)
    await db.commit()
    await db.refresh(db_trip)
    return db_trip

async def get_user_trips(db: AsyncSession, user_id: int) -> List[Trip]:
    result = await db.execute(select(Trip).filter(Trip.user_id == user_id))
    return result.scalars().all()

async def get_trip(db: AsyncSession, trip_id: int, user_id: int) -> Optional[Trip]:
    result = await db.execute(select(Trip).filter(Trip.id == trip_id, Trip.user_id == user_id))
    return result.scalars().first()

async def update_trip_itinerary(db: AsyncSession, trip_id: int, itinerary: dict) -> Trip:
    result = await db.execute(select(Trip).filter(Trip.id == trip_id))
    trip = result.scalars().first()
    if trip:
        trip.itinerary = itinerary
        await db.commit()
        await db.refresh(trip)
    return trip
