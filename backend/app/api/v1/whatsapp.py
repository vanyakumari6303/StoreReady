import logging
import uuid
import hmac
import hashlib
from typing import Dict, Any, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status, Request, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database.session import get_db
from app.api.v1.deps import get_current_tenant
from app.models.tenant import Tenant
from app.models.store import Store
from app.services.notification_service import get_whatsapp_provider, WhatsAppCloudProvider
from app.core.config import settings
from pydantic import BaseModel

router = APIRouter()
logger = logging.getLogger("whatsapp_webhook")


class WhatsAppMessagePayload(BaseModel):
    object: str
    entry: list


class SendWhatsAppMessageRequest(BaseModel):
    phone_number: str
    message: str
    template_name: Optional[str] = None
    template_language: str = "en_US"
    template_components: Optional[list] = None


@router.get("/webhook")
async def verify_whatsapp_webhook(
    hub_mode: str = Query(None, alias="hub.mode"),
    hub_challenge: str = Query(None, alias="hub.challenge"),
    hub_verify_token: str = Query(None, alias="hub.verify_token")
):
    """
    Verification endpoint for Meta/WhatsApp Webhook setup.
    """
    verify_token = settings.WHATSAPP_WEBHOOK_VERIFY_TOKEN
    
    if hub_mode == "subscribe" and hub_challenge:
        if verify_token and hub_verify_token != verify_token:
            logger.warning("WhatsApp webhook verification failed: invalid token")
            raise HTTPException(status_code=403, detail="Invalid verify token")
        
        logger.info(f"WhatsApp Webhook verified with challenge: {hub_challenge}")
        return int(hub_challenge)
    
    return {"message": "WhatsApp Webhook verification page"}


@router.post("/webhook")
async def receive_whatsapp_webhook(
    request: Request,
    x_hub_signature_256: str = Header(None, alias="X-Hub-Signature-256"),
    db: AsyncSession = Depends(get_db)
):
    """
    Webhook listener that receives messages from Meta/WhatsApp Cloud API.
    """
    body = await request.body()
    payload = await request.json()
    
    # Verify webhook signature if app secret is configured
    if settings.WHATSAPP_APP_SECRET:
        expected_signature = "sha256=" + hmac.new(
            settings.WHATSAPP_APP_SECRET.encode(),
            body,
            hashlib.sha256
        ).hexdigest()
        
        if not hmac.compare_digest(x_hub_signature_256 or "", expected_signature):
            logger.warning("WhatsApp webhook signature verification failed")
            raise HTTPException(status_code=401, detail="Invalid signature")
    
    logger.info(f"Received WhatsApp webhook event: {payload}")
    
    # Process the message
    entries = payload.get("entry", [])
    for entry in entries:
        changes = entry.get("changes", [])
        for change in changes:
            value = change.get("value", {})
            messages = value.get("messages", [])
            contacts = value.get("contacts", [])
            
            for msg in messages:
                msg_type = msg.get("type", "")
                from_num = msg.get("from", "")
                msg_id = msg.get("id", "")
                
                logger.info(f"Incoming WhatsApp message from {from_num}: type={msg_type}, id={msg_id}")
                
                if msg_type == "text":
                    text_body = msg.get("text", {}).get("body", "")
                    logger.info(f"Text message from {from_num}: {text_body}")
                    # TODO: Process text commands (order confirmations, etc.)
                
                elif msg_type == "interactive":
                    interactive = msg.get("interactive", {})
                    if interactive.get("type") == "button_reply":
                        button_id = interactive.get("button_reply", {}).get("id", "")
                        logger.info(f"Button reply from {from_num}: {button_id}")
                        # TODO: Handle button replies for order actions
                
                # Mark message as read
                # In production, you might want to send a read receipt
    
    return {"status": "event_received"}


@router.post("/send-message")
async def send_whatsapp_message(
    data: SendWhatsAppMessageRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Send a WhatsApp message via Cloud API.
    Supports both text messages and template messages.
    """
    # Get tenant's store with WhatsApp config
    store_res = await db.execute(
        select(Store).where(Store.tenant_id == tenant.id)
    )
    store = store_res.scalar_one_or_none()
    
    if not store:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No store found for tenant"
        )
    
    # Determine provider - use store config if available, else global settings
    provider = get_whatsapp_provider()
    
    if not isinstance(provider, WhatsAppCloudProvider):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="WhatsApp Cloud API not configured. Please set WHATSAPP_CLOUD_API_TOKEN and WHATSAPP_CLOUD_PHONE_NUMBER_ID in environment or configure store-level WhatsApp settings."
        )
    
    if data.template_name:
        # Send template message
        result = await provider.send_template_message(
            recipient=data.phone_number,
            template_name=data.template_name,
            language_code=data.template_language,
            components=data.template_components
        )
    else:
        # Send text message
        result = await provider.send_text_message(
            recipient=data.phone_number,
            message=data.message
        )
    
    if result.get("status") == "success":
        return {
            "success": True,
            "recipient": data.phone_number,
            "message_id": result.get("message_id"),
            "detail": "WhatsApp message sent successfully"
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"WhatsApp API error: {result.get('error', 'Unknown error')}"
        )


@router.post("/send-order-update")
async def send_whatsapp_order_update(
    phone_number: str,
    message: str,
    tenant: Tenant = Depends(get_current_tenant),
):
    """
    Send order update message to customer via WhatsApp.
    Uses the configured WhatsApp Cloud API provider.
    """
    logger.info(f"Sending WhatsApp order update to {phone_number} for Tenant {tenant.id}: {message}")
    
    provider = get_whatsapp_provider()
    
    if isinstance(provider, WhatsAppCloudProvider):
        result = await provider.send_text_message(phone_number, message)
        
        if result.get("status") == "success":
            return {
                "success": True,
                "recipient": phone_number,
                "message_id": result.get("message_id"),
                "message_status": "sent",
                "detail": "WhatsApp notification sent successfully"
            }
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"WhatsApp API error: {result.get('error', 'Unknown error')}"
            )
    
    # Fallback to mock for development
    logger.warning("Using mock WhatsApp provider - configure WHATSAPP_CLOUD_API_TOKEN for production")
    return {
        "success": True,
        "recipient": phone_number,
        "message_status": "delivered_mock",
        "detail": "WhatsApp notification successfully simulated (mock mode)"
    }


@router.get("/config/status")
async def get_whatsapp_config_status(
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Check WhatsApp configuration status for the current tenant.
    """
    store_res = await db.execute(
        select(Store).where(Store.tenant_id == tenant.id)
    )
    store = store_res.scalar_one_or_none()
    
    has_global_config = bool(settings.WHATSAPP_CLOUD_API_TOKEN and settings.WHATSAPP_CLOUD_PHONE_NUMBER_ID)
    has_store_config = bool(
        store and store.whatsapp_cloud_api_token and store.whatsapp_cloud_phone_number_id
    )
    
    return {
        "tenant_id": str(tenant.id),
        "global_configured": has_global_config,
        "store_configured": has_store_config,
        "store_whatsapp_number": store.whatsapp_number if store else None,
        "ready_for_production": has_global_config or has_store_config
    }
