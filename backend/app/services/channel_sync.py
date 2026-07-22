import uuid
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

import httpx
from app.models.store import Store
from app.models.product import Product

logger = logging.getLogger("channel_sync")


class MarketplaceError(Exception):
    """Custom exception for marketplace API errors."""
    def __init__(self, message: str, status_code: int = None, response: dict = None):
        super().__init__(message)
        self.status_code = status_code
        self.response = response


class FlavoursOfIndiaProvider:
    """FlavoursOfIndia marketplace integration provider."""
    
    def __init__(self, api_key: str, merchant_id: str, base_url: str = None):
        self.api_key = api_key
        self.merchant_id = merchant_id
        self.base_url = base_url or "https://api.flavoursofindia.com/v1"
        self.client: Optional[httpx.AsyncClient] = None
    
    async def _get_client(self) -> httpx.AsyncClient:
        if self.client is None:
            self.client = httpx.AsyncClient(
                timeout=30.0,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                    "X-Merchant-ID": self.merchant_id
                }
            )
        return self.client
    
    async def close(self):
        if self.client:
            await self.client.aclose()
            self.client = None
    
    def _map_product(self, product: Product) -> Dict[str, Any]:
        """Map StoreReady product to FlavoursOfIndia format."""
        return {
            "external_id": str(product.id),
            "name": product.name,
            "description": product.description or "",
            "sku": product.sku or f"SR-{product.id}",
            "price": float(product.price),
            "compare_at_price": float(product.compare_at_price) if product.compare_at_price else None,
            "category": product.category or "General",
            "brand": product.brand or "",
            "tags": product.tags or [],
            "images": product.images or [],
            "weight": float(product.weight) if product.weight else 0,
            "weight_unit": "kg",
            "inventory_quantity": product.stock_quantity,
            "track_inventory": product.track_inventory if hasattr(product, 'track_inventory') else True,
            "requires_shipping": True,
            "status": "active" if product.is_active else "inactive",
            "metafields": {
                "storeready_tenant_id": str(product.tenant_id),
                "storeready_product_id": str(product.id)
            }
        }
    
    async def sync_products(self, products: List[Product]) -> Dict[str, Any]:
        """Sync products to FlavoursOfIndia marketplace."""
        client = await self._get_client()
        
        payload = {
            "merchant_id": self.merchant_id,
            "products": [self._map_product(p) for p in products]
        }
        
        try:
            response = await client.post(
                f"{self.base_url}/catalog/sync",
                json=payload
            )
            
            if response.status_code == 200:
                data = response.json()
                logger.info(f"FlavoursOfIndia sync successful: {data.get('synced_count', 0)} products")
                return {
                    "success": True,
                    "synced_count": data.get("synced_count", 0),
                    "failed_count": data.get("failed_count", 0),
                    "details": data.get("details", []),
                    "raw_response": data
                }
            else:
                error_data = response.json() if response.content else {}
                raise MarketplaceError(
                    f"FlavoursOfIndia sync failed: {response.status_code}",
                    status_code=response.status_code,
                    response=error_data
                )
        except httpx.TimeoutException:
            raise MarketplaceError("FlavoursOfIndia API timeout", status_code=408)
        except httpx.RequestError as e:
            raise MarketplaceError(f"FlavoursOfIndia connection error: {str(e)}")
    
    async def get_product(self, external_id: str) -> Dict[str, Any]:
        """Get product from FlavoursOfIndia."""
        client = await self._get_client()
        response = await client.get(f"{self.base_url}/catalog/products/{external_id}")
        if response.status_code == 200:
            return response.json()
        raise MarketplaceError(f"Product not found: {response.status_code}", status_code=response.status_code)
    
    async def update_inventory(self, external_id: str, quantity: int) -> Dict[str, Any]:
        """Update inventory on FlavoursOfIndia."""
        client = await self._get_client()
        response = await client.patch(
            f"{self.base_url}/catalog/products/{external_id}/inventory",
            json={"quantity": quantity}
        )
        if response.status_code == 200:
            return response.json()
        raise MarketplaceError(f"Inventory update failed: {response.status_code}", status_code=response.status_code)


class UnityKartProvider:
    """UnityKart marketplace integration provider."""
    
    def __init__(self, api_token: str, merchant_id: str, base_url: str = None):
        self.api_token = api_token
        self.merchant_id = merchant_id
        self.base_url = base_url or "https://api.unitykart.com/merchant"
        self.client: Optional[httpx.AsyncClient] = None
    
    async def _get_client(self) -> httpx.AsyncClient:
        if self.client is None:
            self.client = httpx.AsyncClient(
                timeout=30.0,
                headers={
                    "Authorization": f"Bearer {self.api_token}",
                    "Content-Type": "application/json",
                    "X-Merchant-ID": self.merchant_id
                }
            )
        return self.client
    
    async def close(self):
        if self.client:
            await self.client.aclose()
            self.client = None
    
    def _map_product(self, product: Product) -> Dict[str, Any]:
        """Map StoreReady product to UnityKart format."""
        return {
            "product_id": str(product.id),
            "title": product.name,
            "description": product.description or "",
            "sku": product.sku or f"UK-{product.id}",
            "price": float(product.price),
            "mrp": float(product.compare_at_price) if product.compare_at_price else float(product.price),
            "category": product.category or "General",
            "brand": product.brand or "",
            "images": product.images or [],
            "stock": product.stock_quantity,
            "weight": float(product.weight) if product.weight else 0.5,
            "dimensions": {
                "length": 10,
                "width": 10,
                "height": 5
            },
            "tags": product.tags or [],
            "is_active": product.is_active,
            "attributes": {
                "storeready_tenant_id": str(product.tenant_id),
                "storeready_product_id": str(product.id)
            }
        }
    
    async def sync_products(self, products: List[Product]) -> Dict[str, Any]:
        """Sync products to UnityKart marketplace."""
        client = await self._get_client()
        
        payload = {
            "merchant_id": self.merchant_id,
            "products": [self._map_product(p) for p in products]
        }
        
        try:
            response = await client.post(
                f"{self.base_url}/products/sync",
                json=payload
            )
            
            if response.status_code == 200:
                data = response.json()
                logger.info(f"UnityKart sync successful: {data.get('synced', 0)} products")
                return {
                    "success": True,
                    "synced_count": data.get("synced", 0),
                    "failed_count": data.get("failed", 0),
                    "details": data.get("results", []),
                    "raw_response": data
                }
            else:
                error_data = response.json() if response.content else {}
                raise MarketplaceError(
                    f"UnityKart sync failed: {response.status_code}",
                    status_code=response.status_code,
                    response=error_data
                )
        except httpx.TimeoutException:
            raise MarketplaceError("UnityKart API timeout", status_code=408)
        except httpx.RequestError as e:
            raise MarketplaceError(f"UnityKart connection error: {str(e)}")
    
    async def get_product(self, product_id: str) -> Dict[str, Any]:
        """Get product from UnityKart."""
        client = await self._get_client()
        response = await client.get(f"{self.base_url}/products/{product_id}")
        if response.status_code == 200:
            return response.json()
        raise MarketplaceError(f"Product not found: {response.status_code}", status_code=response.status_code)
    
    async def update_inventory(self, product_id: str, stock: int) -> Dict[str, Any]:
        """Update inventory on UnityKart."""
        client = await self._get_client()
        response = await client.patch(
            f"{self.base_url}/products/{product_id}/inventory",
            json={"stock": stock}
        )
        if response.status_code == 200:
            return response.json()
        raise MarketplaceError(f"Inventory update failed: {response.status_code}", status_code=response.status_code)


async def get_marketplace_provider(store: Store, marketplace: str):
    """Get the appropriate marketplace provider based on store configuration."""
    if marketplace.lower() == "flavours_of_india" or marketplace.lower() == "foi":
        if not store.foi_api_key or not store.foi_merchant_id:
            raise ValueError("FlavoursOfIndia not configured for this store")
        return FlavoursOfIndiaProvider(
            api_key=store.foi_api_key,
            merchant_id=store.foi_merchant_id,
            base_url=store.foi_api_base_url
        )
    elif marketplace.lower() == "unity_kart" or marketplace.lower() == "unitykart":
        if not store.unitykart_api_token or not store.unitykart_merchant_id:
            raise ValueError("UnityKart not configured for this store")
        return UnityKartProvider(
            api_token=store.unitykart_api_token,
            merchant_id=store.unitykart_merchant_id,
            base_url=store.unitykart_api_base_url
        )
    else:
        raise ValueError(f"Unknown marketplace: {marketplace}")


async def sync_catalog_to_marketplace(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    marketplace: str
) -> Dict[str, Any]:
    """
    Sync tenant's active catalog to a marketplace.
    Returns sync result with counts and details.
    """
    # Get store with marketplace config
    store_res = await db.execute(
        select(Store).where(Store.tenant_id == tenant_id)
    )
    store = store_res.scalar_one_or_none()
    
    if not store:
        raise ValueError("No store found for tenant")
    
    # Get active products
    products_res = await db.execute(
        select(Product).where(
            Product.tenant_id == tenant_id,
            Product.is_active == True
        )
    )
    products = products_res.scalars().all()
    
    if not products:
        return {
            "success": True,
            "marketplace": marketplace,
            "synchronized_products_count": 0,
            "details": "No active products to sync"
        }
    
    try:
        provider = await get_marketplace_provider(store, marketplace)
        result = await provider.sync_products(list(products))
        await provider.close()
        
        return {
            "success": result.get("success", False),
            "marketplace": marketplace,
            "synchronized_products_count": result.get("synced_count", 0),
            "details": result.get("details", f"Catalog synced to {marketplace}")
        }
    except MarketplaceError as e:
        logger.error(f"Marketplace sync failed for {marketplace}: {e}")
        return {
            "success": False,
            "marketplace": marketplace,
            "synchronized_products_count": 0,
            "details": str(e)
        }
    except ValueError as e:
        logger.error(f"Marketplace config error: {e}")
        return {
            "success": False,
            "marketplace": marketplace,
            "synchronized_products_count": 0,
            "details": str(e)
        }