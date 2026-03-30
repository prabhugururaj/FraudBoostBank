from fastapi import APIRouter

from src.auth.routers import auth_router
from src.user.routers import user_router
from src.rule.routers import rule_router
from src.transaction.router import transaction_router
from src.table.routers import table_router
from src.setting.routers import setting_router
from src.case.routers import case_router
from src.dashboard.routers import dashboard_router
from src.packages.third_party.routers import third_party_router
from src.custom_model.routers import models_router
from src.external_api.routers import external_api_router

router_root = APIRouter(prefix="/api/v1")
router_root.include_router(auth_router)
router_root.include_router(user_router)
router_root.include_router(transaction_router)
router_root.include_router(rule_router)
router_root.include_router(table_router)
router_root.include_router(third_party_router)
router_root.include_router(setting_router)
router_root.include_router(dashboard_router)
router_root.include_router(case_router)
router_root.include_router(models_router)
router_root.include_router(external_api_router)
