import asyncio
import httpx

BASE_URL = "http://127.0.0.1:8000/api/v1"

async def verify_auto_product_image():
    print("\n--- Testing Product Creation Without Image (Auto-Search Feature) ---")
    async with httpx.AsyncClient(timeout=15.0) as client:
        # 1. Admin Login or Quick Onboarding to get token & tenant_id
        headers = {"X-Tenant-ID": "00000000-0000-0000-0000-000000000001"}
        login_res = await client.post(
            f"{BASE_URL}/auth/login",
            json={"email": "admin@storeready.com", "password": "password123"},
            headers=headers
        )
        if login_res.status_code == 200:
            token = login_res.json()["data"]["access_token"]
            tenant_id = login_res.json()["data"].get("tenant_id", "00000000-0000-0000-0000-000000000001")
        else:
            reg_res = await client.post(
                f"{BASE_URL}/onboarding/create-tenant",
                json={
                    "business_name": "Verification Store",
                    "owner_email": "verify_test@storeready.com",
                    "owner_password": "Password123!",
                    "owner_name": "Verifier Admin",
                    "category": "electronics"
                }
            )
            assert reg_res.status_code == 200, f"Onboarding failed: {reg_res.text}"
            token = reg_res.json()["access_token"]
            tenant_id = reg_res.json()["tenant_id"]

        headers = {
            "Authorization": f"Bearer {token}",
            "X-Tenant-ID": str(tenant_id)
        }

        # 2. Create Product WITHOUT image_url (merchant omitted image)
        prod_payload = {
            "name": "Wireless Noise-Cancelling Headphones Pro",
            "description": "Premium over-ear wireless bluetooth headphones with active noise reduction",
            "price": 199.99,
            "stock_quantity": 25,
            "category": "Electronics"
        }
        print(f"Creating product without image: '{prod_payload['name']}'...")
        create_res = await client.post(f"{BASE_URL}/products/", json=prod_payload, headers=headers)
        assert create_res.status_code == 200, f"Failed to create product: {create_res.text}"
        
        created_prod = create_res.json()
        print(f"[SUCCESS] Product created! ID: {created_prod['id']}")
        print(f"[AUTO-IMAGE] Auto-Assigned image_url: {created_prod.get('image_url')}")
        assert created_prod.get("image_url"), "Expected auto-assigned image_url, but got None/empty!"
        assert created_prod["image_url"].startswith("http"), f"Invalid image_url format: {created_prod['image_url']}"

        # 3. Retrieve Product by ID
        get_res = await client.get(f"{BASE_URL}/products/{created_prod['id']}", headers=headers)
        assert get_res.status_code == 200, f"Failed to get single product: {get_res.text}"
        fetched_prod = get_res.json()
        assert fetched_prod.get("image_url") == created_prod["image_url"]
        print("[SUCCESS] GET /products/{id} returned auto-assigned image_url correctly!")

        # 4. Check Storefront Products Endpoint
        sf_res = await client.get(f"{BASE_URL}/storefront/products", headers=headers)
        assert sf_res.status_code == 200, f"Failed to fetch storefront products: {sf_res.text}"
        print("[SUCCESS] GET /storefront/products returned HTTP 200 with catalog list!")

        print("\nALL AUTO-IMAGE VERIFICATION CHECKS PASSED SUCCESSFULLY!\n")

if __name__ == "__main__":
    asyncio.run(verify_auto_product_image())
