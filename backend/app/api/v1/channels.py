import logging
import uuid
from typing import Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database.session import get_db
from app.api.v1.deps import get_current_tenant
from app.models.tenant import Tenant
from app.models.store import Store
from app.models.product import Product
from app.services.channel_sync import sync_catalog_to_marketplace, MarketplaceError
from pydantic import BaseModel

router = APIRouter()
logger = logging.getLogger("channel_sync")


class ChannelSyncResponse(BaseModel):
    success: bool
    channel: str
    synchronized_products_count: int
    details: str


class ChannelConfigResponse(BaseModel):
    marketplace: str
    configured: bool
    merchant_id: str | None = None
    api_base_url: str | None = None


@router.get("/config", response_model=List[ChannelConfigResponse])
async def get_channel_config(
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Get marketplace configuration status for the current tenant.
    """
    store_res = await db.execute(
        select(Store).where(Store.tenant_id == tenant.id)
    )
    store = store_res.scalar_one_or_none()
    
    if not store:
        return []
    
    channels = []
    
    # FlavoursOfIndia
    channels.append(ChannelConfigResponse(
        marketplace="FlavoursOfIndia",
        configured=bool(store.foi_api_key and store.foi_merchant_id),
        merchant_id=store.foi_merchant_id,
        api_base_url=store.foi_api_base_url
    ))
    
    # UnityKart
    channels.append(ChannelConfigResponse(
        marketplace="UnityKart",
        configured=bool(store.unitykart_api_token and store.unitykart_merchant_id),
        merchant_id=store.unitykart_merchant_id,
        api_base_url=store.unitykart_api_base_url
    ))
    
    return channels


@router.post("/sync/flavours-of-india", response_model=ChannelSyncResponse)
async def sync_flavours_of_india(
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Syncs the active tenant catalog to the FlavoursOfIndia regional marketplace.
    Requires store-level FOI_API_KEY and FOI_MERCHANT_ID configuration.
    """
    try:
        result = await sync_catalog_to_marketplace(db, tenant.id, "flavours_of_india")
        
        if not result["success"]:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=result["details"]
            )
        
        return ChannelSyncResponse(
            success=True,
            channel="FlavoursOfIndia",
            synchronized_products_count=result["synchronized_products_count"],
            details=result["details"]
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except MarketplaceError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"FlavoursOfIndia API error: {str(e)}"
        )
    except Exception as e:
        logger.exception("FlavoursOfIndia sync error")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"FlavoursOfIndia sync failure: {str(e)}"
        )


@router.post("/sync/unity-kart", response_model=ChannelSyncResponse)
async def sync_unity_kart(
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Syncs the active tenant catalog to the UnityKart national marketplace.
    Requires store-level UNITYKART_API_TOKEN and UNITYKART_MERCHANT_ID configuration.
    """
    try:
        result = await sync_catalog_to_marketplace(db, tenant.id, "unity_kart")
        
        if not result["success"]:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=result["details"]
            )
        
        return ChannelSyncResponse(
            success=True,
            channel="UnityKart",
            synchronized_products_count=result["synchronized_products_count"],
            details=result["details"]
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except MarketplaceError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"UnityKart API error: {str(e)}"
        )
    except Exception as e:
        logger.exception("UnityKart sync error")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"UnityKart sync failure: {str(e)}"
        )


@router.post("/sync/all", response_model=List[ChannelSyncResponse])
async def sync_all_channels(
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Sync catalog to all configured marketplaces.
    """
    results = []
    
    # Check FlavoursOfIndia
    store_res = await db.execute(
        select(Store).where(Store.tenant_id == tenant.id)
    )
    store = store_res.scalar_one_or_none()
    
    if store and store.foi_api_key and store.foi_merchant_id:
        result = await sync_catalog_to_marketplace(db, tenant.id, "flavours_of_india")
        results.append(ChannelSyncResponse(
            success=result["success"],
            channel="FlavoursOfIndia",
            synchronized_products_count=result["synchronized_products_count"],
            details=result["details"]
        ))
    
    if store and store.unitykart_api_token and store.unitykart_merchant_id:
        result = await sync_catalog_to_marketplace(db, tenant.id, "unity_kart")
        results.append(ChannelSyncResponse(
            success=result["success"],
            channel="UnityKart",
            synchronized_products_count=result["synchronized_products_count"],
            details=result["details"]
        ))
    
    if not results:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No marketplaces configured for this store"
        )
    
    return results


@router.post("/inventory/update")
async def update_marketplace_inventory(
    marketplace: str = Query(..., description="Marketplace: flavours_of_india or unity_kart"),
    product_id: uuid.UUID = Query(..., description="StoreReady product ID"),
    quantity: int = Query(..., ge=0, description="New inventory quantity"),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Update inventory for a specific product on a marketplace.
    """
    from app.services.channel_sync import get_marketplace_provider
    from app.models.product import Product
    
    # Get product
    product_res = await db.execute(
        select(Product).where(Product.id == product_id, Product.tenant_id == tenant.id)
    )
    product = product_res.scalar_one_or_none()
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Get store config
    store_res = await db.execute(
        select(Store).where(Store.tenant_id == tenant.id)
    )
    store = store_res.scalar_one_or_none()
    
    if not store:
        raise HTTPException(status_code=404, detail="Store not found")
    
    try:
        provider = await get_marketplace_provider(store, marketplace)
        external_id = str(product.id)
        result = await provider.update_inventory(external_id, quantity)
        await provider.close()
        
        return {
            "success": True,
            "marketplace": marketplace,
            "product_id": str(product_id),
            "new_quantity": quantity,
            "details": "Inventory updated successfully"
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except MarketplaceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.exception("Inventory update error")
        raise HTTPException(status_code=500, detail=str(e))
