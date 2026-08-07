import asyncio
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app

def test_google_login():
    client = TestClient(app)
    
    mock_idinfo = {
        "iss": "https://accounts.google.com",
        "email_verified": True,
        "email": "vanyak6303@gmail.com",
        "name": "Test Customer Existing",
        "picture": "http://example.com/pic.jpg",
        "sub": "google-sub-123456"
    }

    print("Patching google verification for existing email...")
    target = "google.oauth2.id_token.verify_oauth2_token"
    
    with patch(target, return_value=mock_idinfo) as mock_verify:
        try:
            response = client.post(
                "/api/v1/storefront/auth/google-login",
                json={"credential": "some_valid_looking_token"},
                headers={"X-Tenant-ID": "74f01187-48d3-4fcd-9194-8cc57f4282ae"}
            )
            print("Response status code:", response.status_code)
            print("Response content:", response.text)
        except Exception as e:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    test_google_login()
