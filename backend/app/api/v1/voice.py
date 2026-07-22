from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.models.user import User
from app.models.tenant import Tenant
from app.services.voice_service import parse_and_execute_voice_command
from pydantic import BaseModel

router = APIRouter()

class VoiceCommandRequest(BaseModel):
    text: str

@router.post("/parse")
async def parse_voice(
    payload: VoiceCommandRequest,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    result = await parse_and_execute_voice_command(
        db=db,
        tenant_id=tenant.id,
        text=payload.text,
        user_id=current_user.id
    )
    return result
