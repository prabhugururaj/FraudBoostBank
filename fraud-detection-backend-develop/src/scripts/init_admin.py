#!/usr/bin/env python

import asyncio
import logging
import sys
from pathlib import Path

# Add root directory to Python path
sys.path.append(str(Path(__file__).resolve().parents[2]))

from src.auth.enums import RoleEnum
from src.common.database.session import get_db
from src.common.settings import Settings
from src.user.user_repository import UserRepository
from src.setting.repository import SettingRepository

# Logging Settings
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

settings = Settings()


async def create_admin_account():
    logger.info(f"Start creating the initial administrator account: {settings.ADMIN_EMAIL}")

    async for db in get_db():
        user_repository = UserRepository(db)
        setting_repository = SettingRepository(db)
        try:
            
            config = await setting_repository.get_current()
            if not config:
                await setting_repository.insert_one(settings.ML_DEFAULT_MODEL)
            
            # Check if an account already exists
            existing_admin = await user_repository.get_by_email(
                settings.ADMIN_EMAIL
            )
            if existing_admin:
                logger.info(f"An administrator account already exists: {settings.ADMIN_EMAIL}")
                return

            await user_repository.create(
                email=settings.ADMIN_EMAIL,
                role=RoleEnum.ADMIN,
                password=settings.ADMIN_PASS
            )

            logger.info(
                f"Administrator account has been created successfully: {settings.ADMIN_EMAIL}"
            )

        except Exception as e:
            logger.error(f"Error creating administrator account: {str(e)}")
            raise


if __name__ == "__main__":
    try:
        asyncio.run(create_admin_account())
        logger.info("Initialization script execution completed!")
    except Exception as e:
        logger.error(f"Failed to execute initialization script: {str(e)}")
        sys.exit(1)
