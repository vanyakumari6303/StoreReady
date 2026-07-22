import asyncio
import uuid
import httpx
import sys
import os

LOG_PATH = r"c:\Users\vanya\Desktop\SStoreRReady\backend\e2e_results.txt"

def write_log(msg):
    print(msg)
    with open(LOG_PATH, "a", encoding="utf-8") as f:
        f.write(msg + "\n")

async def run_e2e_tests():
    # Clear the log file
    with open(LOG_PATH, "w", encoding="utf-8") as f:
        f.write("=== E2E API Verification Run ===\n")
        
    base_url = "http://127.0.0.1:8000/api/v1"
    unique_suffix = uuid.uuid4().hex[:6]
    
    payload = {
        "business_name": f"E2E Test Store {unique_suffix}",
        "category": "fashion",
        "owner_name": "E2E Owner",
        "owner_email": f"owner_{unique_suffix}@test.com",
        "owner_password": "StrongPass1!"
    }
    
    async with httpx.AsyncClient() as client:
        # 1. POST onboarding/create-tenant (Success)
        write_log("1. Testing successful onboarding...")
        try:
            res = await client.post(f"{base_url}/onboarding/create-tenant", json=payload)
            write_log(f"Status: {res.status_code}")
            if res.status_code != 200:
                write_log(f"Error: {res.text}")
                return False
                
            data = res.json()
            write_log(f"Onboarding Response: {data}")
            tenant_id = data.get("tenant_id")
            access_token = data.get("access_token")
        except Exception as e:
            write_log(f"Failed during step 1: {e}")
            return False
        
        if not tenant_id or not access_token:
            write_log("Missing tenant_id or access_token in response!")
            return False
            
        # 2. POST onboarding/create-tenant (Duplicate - Conflict)
        write_log("\n2. Testing duplicate email onboarding conflict...")
        try:
            res_dup = await client.post(f"{base_url}/onboarding/create-tenant", json=payload)
            write_log(f"Status: {res_dup.status_code}")
            write_log(f"Response: {res_dup.text}")
            if res_dup.status_code != 409:
                write_log(f"Expected 409 Conflict, got {res_dup.status_code}")
                return False
        except Exception as e:
            write_log(f"Failed during step 2: {e}")
            return False
            
        headers = {
            "Authorization": f"Bearer {access_token}",
            "X-Tenant-ID": tenant_id
        }
        
        # 3. GET auth/me
        write_log("\n3. Testing GET auth/me...")
        try:
            res_me = await client.get(f"{base_url}/auth/me", headers=headers)
            write_log(f"Status: {res_me.status_code}")
            write_log(f"Response: {res_me.json()}")
            if res_me.status_code != 200:
                return False
        except Exception as e:
            write_log(f"Failed during step 3: {e}")
            return False
            
        # 4. GET dashboard
        write_log("\n4. Testing GET dashboard...")
        try:
            res_dash = await client.get(f"{base_url}/dashboard/", headers=headers)
            write_log(f"Status: {res_dash.status_code}")
            if res_dash.status_code != 200:
                write_log(f"Error: {res_dash.text}")
                return False
            write_log(f"Dashboard Response: {res_dash.json()}")
        except Exception as e:
            write_log(f"Failed during step 4: {e}")
            return False
        
        write_log("\nALL TESTS PASSED SUCCESSFULLY!")
        return True

if __name__ == "__main__":
    asyncio.run(run_e2e_tests())
