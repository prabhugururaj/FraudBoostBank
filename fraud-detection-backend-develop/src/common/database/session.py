from typing import Generator
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from src.common.settings import Settings


settings = Settings()
ASYNC_DATABASE_URL = settings.ASYNC_DATABASE_URL

engine = create_async_engine(
    ASYNC_DATABASE_URL,
    # echo=True,
    pool_size=int(settings.POOL_SIZE),
    max_overflow=int(settings.MAX_OVERFLOW),
    pool_recycle=int(settings.POOL_RECYCLE),
)

SessionLocal: AsyncSession = async_sessionmaker(
    autocommit=False, autoflush=False, bind=engine, expire_on_commit=False
)


async def get_db() -> Generator:
    async with SessionLocal() as session:
        yield session
