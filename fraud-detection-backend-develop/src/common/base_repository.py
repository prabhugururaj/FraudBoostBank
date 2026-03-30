from sqlalchemy.ext.asyncio import AsyncSession


class BaseRepository:
    def __init__(self, db: AsyncSession | None = None) -> None:
        self.db = db

    async def _get_one(self, query):
        result = await self.db.execute(query)
        return result.unique().scalar_one_or_none()

    async def _get_all(self, query):
        result = await self.db.execute(query)
        return result.unique().scalars().all()

    async def _update_one(self, obj):
        self.db.add(obj)
        await self.db.commit()
        await self.db.refresh(obj)
        return obj

    async def _delete_one(self, obj):
        await self.db.delete(obj)
        await self.db.commit()

    async def _insert_one(self, obj, should_commit: bool = True):
        self.db.add(obj)

        if should_commit:
            await self.db.commit()

        await self.db.flush()
        await self.db.refresh(obj)
        return obj

    async def _raw_query_many(self, query):
        return (await self.db.execute(query)).mappings().all()

    async def _raw_query_many_no_mapping(self, query):
        return (await self.db.execute(query)).fetchall()

    async def _raw_query_one(self, query):
        return (await self.db.execute(query)).mappings().one_or_none()

    async def _get_all_raw(self, query):
        return (await self.db.execute(query)).mappings().all()
     
    async def _execute_scalar(self, query):
        return (await self.db.execute(query)).scalar() or 0
