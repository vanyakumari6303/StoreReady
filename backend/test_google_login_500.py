import asyncio
from unittest.mock import patch
from httpx import AsyncClient
from app.main import app

async def main():
    # Mock google id_token verification to return a mock customer email
    mock_idinfo = {
        "iss": "https://accounts.google.com",
        "email_verified": True,
        "email": "vanyak6303@gmail.com",
        "name": "Tanya kumari",
        "picture": "http://example.com/avatar.jpg",
        "sub": "mock_google_sub_12345"
    }

    with patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_idinfo):
        async with AsyncClient(app=app, base_url="http://test") as client:
            headers = {"X-Tenant-ID": "74f01187-48d3-4fcd-9194-8cc57f4282ae"}
            response = await client.post(
                "/api/v1/storefront/auth/google-login",
                headers=headers,
                json={"credential": "mock_credential_token"}
            )
            print("Status Code:", response.status_code)
            print("Response:", response.text)

if __name__ == "__main__":
    asyncio.run(main())
