import asyncio
import httpx

async def test_linking():
    # We will simulate the storefront customer phone OTP verification flow.
    # 1. Get the current token from user database or simulate login.
    # To keep it simple, let's call the API running on localhost:8000.
    async with httpx.AsyncClient() as client:
        # Since twilio is mock/sandbox in dev, we can request OTP and verify it.
        # Let's register a customer if not exists, or login, get JWT token, then link.
        # Let's register a test customer.
        register_url = "http://127.0.0.1:8000/api/v1/storefront/auth/register"
        email = "test_link_phone_123@example.com"
        reg_payload = {
            "email": email,
            "password": "testpassword123",
            "full_name": "Test Linking User"
        }
        # First query tenant id
        info_res = await client.get("http://127.0.0.1:8000/api/v1/storefront/info")
        tenant_id = info_res.json()["tenant_id"]
        
        headers = {"X-Tenant-ID": tenant_id}
        reg_res = await client.post(register_url, json=reg_payload, headers=headers)
        if reg_res.status_code == 200:
            print("Register success.")
            token_data = reg_res.json()
        else:
            # Try login
            login_url = "http://127.0.0.1:8000/api/v1/storefront/auth/login"
            login_res = await client.post(login_url, json={"email": email, "password": "testpassword123"}, headers=headers)
            print("Login response:", login_res.status_code)
            token_data = login_res.json()
            
        token = token_data["access_token"]
        auth_headers = {
            "X-Tenant-ID": tenant_id,
            "Authorization": f"Bearer {token}"
        }
        
        # Send OTP
        send_res = await client.post(
            "http://127.0.0.1:8000/api/v1/storefront/auth/send-otp",
            json={"phone": "+919876543210"},
            headers=auth_headers
        )
        print("Send OTP response:", send_res.status_code, send_res.json())
        
        # Verify OTP (dev uses sandbox or mock code. Let's see if we can check otp value or verify it)
        # Usually sandbox code is 123456 or similar, or twilio provider returns success in mock.
        # Let's check backend logs or provider config for mock behavior.
        # In Twilio Verify, we can just send any code if sandbox mode is active, or does SmsService mock it?
        # Let's try code '123456'
        verify_res = await client.post(
            "http://127.0.0.1:8000/api/v1/storefront/auth/verify-otp",
            json={"phone": "+919876543210", "otp": "123456"},
            headers=auth_headers
        )
        print("Verify OTP response:", verify_res.status_code, verify_res.json())
        
        # Re-fetch profile
        profile_res = await client.get(
            "http://127.0.0.1:8000/api/v1/storefront/auth/me",
            headers=auth_headers
        )
        print("Profile details:", profile_res.json())

if __name__ == "__main__":
    asyncio.run(test_linking())
