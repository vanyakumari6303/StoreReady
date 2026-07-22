#!/usr/bin/env python3
"""
StoreReady E2E Verification Script
Tests the complete flow from authentication to core features
Uses ASGITransport for in-process testing with test database (file-based SQLite)
Uses a single session for the entire test run (like pytest fixtures)
"""
import asyncio
import sys
import os
import uuid
import json
import traceback
from datetime import datetime, timezone

# MUST set TESTING before any imports that depend on config
os.environ["TESTING"] = "true"

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

# Now import with TESTING=true
from app.core.config import settings
settings.TESTING = True

# Use file-based SQLite for E2E tests to persist data across sessions
TEST_DB_PATH = os.path.join(os.path.dirname(__file__), "test_e2e.db")
if os.path.exists(TEST_DB_PATH):
    os.remove(TEST_DB_PATH)
settings.TEST_DATABASE_URL = f"sqlite+aiosqlite:///{TEST_DB_PATH}"

import httpx
from httpx import ASGITransport
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy import event
from sqlalchemy.engine import Engine

from app.database.base import Base
from app.database.session import get_db
from app.main import app

# bcrypt workaround
import bcrypt
original_hashpw = bcrypt.hashpw

def mock_hashpw(password, salt):
    if len(password) > 72:
        password = password[:72]
    return original_hashpw(password, salt)

bcrypt.hashpw = mock_hashpw

# Create test engine with file-based SQLite
test_engine = create_async_engine(
    settings.TEST_DATABASE_URL,
    echo=False,
)

@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()

TestSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

# Single session for the entire test run (like pytest fixture)
_test_session = None

async def get_test_session():
    """Get or create the test session"""
    global _test_session
    if _test_session is None:
        _test_session = TestSessionLocal()
    return _test_session

# Override the database dependency for the app
async def override_get_db():
    session = await get_test_session()
    print(f"[DEBUG] override_get_db yielding session: {id(session)}")
    try:
        yield session
    finally:
        print(f"[DEBUG] override_get_db cleanup for session: {id(session)}")

app.dependency_overrides[get_db] = override_get_db

class E2ETester:
    def __init__(self):
        self.client = httpx.AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
            timeout=30.0
        )
        self.tenant_id = None
        self.access_token = None
        self.refresh_token = None
        
    async def close(self):
        global _test_session
        await self.client.aclose()
        if _test_session:
            await _test_session.close()
            _test_session = None
    
    def _auth_headers(self):
        return {
            "X-Tenant-ID": str(self.tenant_id),
            "Authorization": f"Bearer {self.access_token}"
        } if self.access_token else {"X-Tenant-ID": str(self.tenant_id)}
    
    async def setup_database(self):
        """Create all tables"""
        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    
    async def teardown_database(self):
        """Drop all tables and remove file"""
        global _test_session
        if _test_session:
            await _test_session.close()
            _test_session = None
        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
        await test_engine.dispose()
        if os.path.exists(TEST_DB_PATH):
            os.remove(TEST_DB_PATH)
    
    async def test_health(self):
        """Test health endpoint"""
        print("\n[1/8] Testing Health Endpoint...")
        resp = await self.client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["success"] == True
        assert data["data"]["status"] == "healthy"
        print("OK Health check passed")
        return True
    
    async def test_register_and_login(self):
        """Test user onboarding and login"""
        print("\n[2/8] Testing Onboarding & Authentication Flow...")
        
        unique = uuid.uuid4().hex[:8]
        email = f"owner_{unique}@test.com"
        password = "StrongPass1!"
        
        # Onboard - creates tenant + owner user + returns JWT
        resp = await self.client.post(
            "/api/v1/onboarding/create-tenant",
            json={
                "business_name": f"E2E Test Business {unique}",
                "category": "food",
                "owner_name": "Test Owner",
                "owner_email": email,
                "owner_password": password
            }
        )
        assert resp.status_code == 200, f"Onboarding failed: {resp.text}"
        data = resp.json()
        self.tenant_id = uuid.UUID(data["tenant_id"])
        self.access_token = data["access_token"]
        self.refresh_token = data.get("refresh_token")
        print(f"OK Onboarded tenant: {self.tenant_id} (slug: {data['tenant_slug']})")
        
        # Verify token works with /auth/me
        resp = await self.client.get(
            "/api/v1/auth/me",
            headers=self._auth_headers()
        )
        assert resp.status_code == 200, f"/auth/me failed: {resp.text}"
        me_data = resp.json()
        assert me_data["email"] == email
        assert me_data["role"] == "owner"
        print("OK /auth/me verified")
        
        return True
    
    async def test_store_setup(self):
        """Test store setup wizard"""
        print("\n[3/8] Testing Store Setup...")
        
        # Create store via setup wizard
        resp = await self.client.post(
            "/api/v1/stores/create",
            json={
                "store_name": "E2E Test Store",
                "store_slug": f"e2e-test-{uuid.uuid4().hex[:6]}",
                "category": "fashion"
            },
            headers=self._auth_headers()
        )
        assert resp.status_code == 200, f"Store creation failed: {resp.text}"
        store = resp.json()
        print(f"OK Store created: ID={store['store_id']}, slug={store['store_slug']}")
        
        return True
    
    async def test_products_crud(self):
        """Test product CRUD operations"""
        print("\n[4/8] Testing Product Management...")
        
        # Create product
        resp = await self.client.post(
            "/api/v1/products/",
            json={
                "name": "E2E Test Product",
                "description": "Test product for E2E verification",
                "price": 999.99,
                "stock_quantity": 50,
                "category": "Test Category",
                "sku": f"E2E-{uuid.uuid4().hex[:8].upper()}"
            },
            headers=self._auth_headers()
        )
        assert resp.status_code == 200, f"Product creation failed: {resp.text}"
        product = resp.json()
        product_id = product["id"]
        print(f"OK Product created: {product['name']} (ID: {product_id})")
        
        # List products
        resp = await self.client.get(
            "/api/v1/products/",
            headers=self._auth_headers()
        )
        assert resp.status_code == 200
        products = resp.json()
        assert len(products) > 0
        print(f"OK Listed {len(products)} products")
        
        # Get product
        resp = await self.client.get(
            f"/api/v1/products/{product_id}",
            headers=self._auth_headers()
        )
        assert resp.status_code == 200
        print("OK Product retrieval successful")
        
        # Update product
        resp = await self.client.put(
            f"/api/v1/products/{product_id}",
            json={"price": 1099.99, "stock_quantity": 60},
            headers=self._auth_headers()
        )
        assert resp.status_code == 200
        updated = resp.json()
        print(f"[DEBUG] Updated product response: {updated}")
        # Price may be returned as string
        assert float(updated["price"]) == 1099.99
        assert updated["stock_quantity"] == 60
        print("OK Product update successful")
        
        return product_id
    
    async def test_customer_creation(self):
        """Test customer creation"""
        print("\n[5/8] Testing Customer Management...")
        
        resp = await self.client.post(
            "/api/v1/customers/",
            json={
                "name": "E2E Test Customer",
                "email": f"customer_{uuid.uuid4().hex[:8]}@test.com",
                "phone": "+919876543210",
                "address": "123 Test Street, Mumbai, Maharashtra 400001"
            },
            headers=self._auth_headers()
        )
        print(f"[DEBUG] Customer creation response: {resp.status_code} - {resp.text}")
        assert resp.status_code in [200, 201], f"Customer creation failed: {resp.text}"
        customer = resp.json()
        print(f"OK Customer created: {customer['name']} (ID: {customer['id']})")
        return customer["id"]
    
    async def test_order_flow(self, product_id, customer_id):
        """Test complete order flow"""
        print("\n[6/8] Testing Order Flow...")
        
        # Add to cart
        resp = await self.client.post(
            "/api/v1/cart/items",
            json={"product_id": product_id, "quantity": 2},
            headers=self._auth_headers()
        )
        assert resp.status_code == 200, f"Add to cart failed: {resp.text}"
        print("OK Item added to cart")
        
        # Checkout with COD
        resp = await self.client.post(
            "/api/v1/cart/checkout",
            json={
                "customer_id": customer_id,
                "payment_provider": "cod"
            },
            headers=self._auth_headers()
        )
        assert resp.status_code == 200, f"Checkout failed: {resp.text}"
        order = resp.json()["sales_order"]
        order_id = order["id"]
        print(f"OK Order created: {order['order_number']} (ID: {order_id})")
        
        # Verify order status progression
        for status in ["processing", "packed", "shipped"]:
            resp = await self.client.patch(
                f"/api/v1/orders/{order_id}/status",
                json={"status": status},
                headers=self._auth_headers()
            )
            assert resp.status_code == 200, f"Status update to {status} failed: {resp.text}"
            print(f"OK Order status updated to: {status}")
        
        return order_id
    
    async def test_shipping_integration(self, order_id):
        """Test shipping provider integration"""
        print("\n[7/8] Testing Shipping Integration...")
        
        # Since shipment is auto-created when order status changes to "shipped",
        # query the database directly for the shipment
        session = await get_test_session()
        from app.models.shipment import Shipment
        from sqlalchemy import select
        
        result = await session.execute(
            select(Shipment).where(Shipment.sales_order_id == uuid.UUID(order_id))
        )
        shipment = result.scalar_one_or_none()
        assert shipment is not None, "No shipment found for order (should be auto-created on shipped status)"
        print(f"OK Found auto-created shipment: {shipment.tracking_number}")
        
        # Add shipment events
        for status in ["in_transit", "out_for_delivery", "delivered"]:
            resp = await self.client.post(
                f"/api/v1/shipments/{shipment.id}/events",
                json={"status": status, "description": f"Status: {status}"},
                headers=self._auth_headers()
            )
            assert resp.status_code == 200, f"Event {status} failed: {resp.text}"
            print(f"OK Shipment event: {status}")
        
        return True
    
    async def test_whatsapp_notifications(self):
        """Test WhatsApp notification endpoint"""
        print("\n[8/8] Testing WhatsApp Notifications...")
        
        resp = await self.client.post(
            "/api/v1/whatsapp/send-order-update",
            params={"phone_number": "+919876543210", "message": "E2E test message"},
            headers=self._auth_headers()
        )
        # Should work in mock mode
        assert resp.status_code in [200, 503], f"WhatsApp failed: {resp.text}"
        if resp.status_code == 200:
            data = resp.json()
            assert data["success"] == True
            print("OK WhatsApp notification sent (mock mode)")
        else:
            print("WARN WhatsApp not configured (expected in test env)")
        
        # Test config status
        resp = await self.client.get(
            "/api/v1/whatsapp/config/status",
            headers=self._auth_headers()
        )
        assert resp.status_code == 200
        config = resp.json()
        print(f"OK WhatsApp config status: global={config['global_configured']}, store={config['store_configured']}")
        
        return True
    
    async def test_analytics_dashboard(self):
        """Test analytics and dashboard endpoints"""
        print("\n[8/8] Testing Analytics & Dashboard...")
        
        # Dashboard KPIs
        resp = await self.client.get(
            "/api/v1/dashboard/",
            headers=self._auth_headers()
        )
        assert resp.status_code == 200, f"Dashboard failed: {resp.text}"
        dashboard = resp.json()
        assert "kpis" in dashboard
        print(f"OK Dashboard KPIs retrieved: {len(dashboard['kpis'])} metrics")
        
        # Analytics endpoints
        endpoints = [
            ("/api/v1/analytics/inventory-valuation", "Inventory Valuation"),
            ("/api/v1/analytics/low-stock", "Low Stock"),
            ("/api/v1/analytics/top-selling", "Top Selling"),
            ("/api/v1/analytics/revenue-summary", "Revenue Summary"),
            ("/api/v1/analytics/dashboard", "Full Dashboard"),
        ]
        
        for endpoint, name in endpoints:
            resp = await self.client.get(
                endpoint,
                headers=self._auth_headers()
            )
            assert resp.status_code == 200, f"{name} failed: {resp.text}"
            print(f"OK {name} endpoint working")
        
        return True
    
    async def test_marketplace_sync(self):
        """Test marketplace sync configuration"""
        print("\n[8/8] Testing Marketplace Sync...")
        
        resp = await self.client.get(
            "/api/v1/channels/config",
            headers=self._auth_headers()
        )
        assert resp.status_code == 200
        channels = resp.json()
        print(f"OK Marketplace config retrieved: {len(channels)} channels")
        for ch in channels:
            print(f"  - {ch['marketplace']}: configured={ch['configured']}")
        
        return True
    
    async def run_all(self):
        """Run all E2E tests"""
        print("=" * 60)
        print(">> StoreReady E2E Verification Starting")
        print("=" * 60)
        
        try:
            await self.setup_database()
            
            await self.test_health()
            await self.test_register_and_login()
            await self.test_store_setup()
            print("[DEBUG] About to test products CRUD")
            product_id = await self.test_products_crud()
            print(f"[DEBUG] Got product_id: {product_id}")
            print("[DEBUG] About to test customer creation")
            customer_id = await self.test_customer_creation()
            print(f"[DEBUG] Got customer_id: {customer_id}")
            order_id = await self.test_order_flow(product_id, customer_id)
            await self.test_shipping_integration(order_id)
            await self.test_whatsapp_notifications()
            await self.test_analytics_dashboard()
            await self.test_marketplace_sync()
            
            print("\n" + "=" * 60)
            print("OK ALL E2E TESTS PASSED!")
            print("=" * 60)
            return True
            
        except AssertionError as e:
            print(f"\nFAIL TEST FAILED: '{e}' (type: {type(e)})")
            import traceback
            traceback.print_exc()
            return False
        except Exception as e:
            traceback.print_exc()
            return False
        finally:
            await self.teardown_database()
            await self.close()

async def main():
    tester = E2ETester()
    success = await tester.run_all()
    exit(0 if success else 1)

if __name__ == "__main__":
    asyncio.run(main())