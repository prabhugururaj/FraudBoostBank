
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import Select, select, or_
from sqlalchemy.exc import IntegrityError
from fastapi import Depends

from src.auth.bcrypt import Bcrypt
from src.auth.enums import RoleEnum
from src.common.constants import EMAIL_IS_EXIST, USER_NOT_FOUND
from src.common.database.session import get_db
from src.common.exceptions.validation_exception import BadRequestException
from src.common.base_repository import BaseRepository
from src.user.dtos.responses.user_response import UserResponse
from src.user.models import User


class UserRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db
    
    async def get_all(
        self, keyword: str = None, role: RoleEnum = None
    ):
        query: Select = select(User).order_by(User.created_at.desc())
        
        if keyword:
            query = query.where(
                or_(
                    User.email.ilike(f"%{keyword}%"), 
                    User.first_name.ilike(f"%{keyword}%"), 
                    User.last_name.ilike(f"%{keyword}%")
                )
            )
            
        if role: 
            query = query.where(User.role == role)
            
        return await self._get_all(query)
    
    async def get_by_email(self, email: str) -> UserResponse:
        query: Select = select(User).filter(User.email == email.lower())
        user: User = await self._get_one(query)
        
        return user
    
    async def get_by_id(self, id: int) -> UserResponse:
        query: Select = select(User).filter(User.id == id)
        user: User = await self._get_one(query)
        if user is None:
            raise BadRequestException(USER_NOT_FOUND)
        
        return user
    
    async def create(
        self, 
        email: str, 
        password: str, 
        first_name: str = None, 
        last_name: str = None, 
        role: RoleEnum = RoleEnum.ADMIN
    ):
        try:
            user: User = User(
                email=email,
                first_name=first_name,
                last_name=last_name,
                role=role,
                password=Bcrypt().hash_password(password)
            )
            await self._insert_one(user)
            
            return user
        except IntegrityError as e:
            await self.db.rollback()
            if "users_email_key" in e.orig.args[0]:
                raise BadRequestException(EMAIL_IS_EXIST)
        except Exception as e:
            await self.db.rollback()
            raise e
    
    async def delete(
        self, id: int
    ):
        try:
            user: User = await self.get_by_id(id)
            
            await self._delete_one(user)
            
        except Exception as e:
            await self.db.rollback()
            raise e
        
async def get_user_repository(
    db: AsyncSession = Depends(get_db),
) -> UserRepository:
    return UserRepository(db)