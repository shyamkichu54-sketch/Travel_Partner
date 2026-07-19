from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.token import TokenPayload
from app.crud.crud_user import get_user_by_email
from sqlalchemy.future import select

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"/api/v1/auth/login", auto_error=False)

async def get_current_user(
    db: AsyncSession = Depends(get_db),
    token: str = Depends(oauth2_scheme)
) -> User:
    async def get_or_create_guest() -> User:
        result = await db.execute(select(User).filter(User.email == "guest@example.com"))
        user = result.scalars().first()
        if not user:
            from app.core.security import get_password_hash
            user = User(
                email="guest@example.com",
                hashed_password=get_password_hash("guestpassword"),
                full_name="Guest Traveler",
                is_active=True
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
        return user

    if not token or token == "guest_token":
        return await get_or_create_guest()

    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        token_data = TokenPayload(**payload)
        if token_data.sub is None:
            return await get_or_create_guest()
        user_id = int(token_data.sub)
    except Exception:
        return await get_or_create_guest()
    
    result = await db.execute(select(User).filter(User.id == user_id))
    user = result.scalars().first()
    if user is None:
        return await get_or_create_guest()
    return user
