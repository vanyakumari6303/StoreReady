import os
import json
import random
import time
from typing import Dict, Any
import httpx
from app.core.config import settings

VERIFICATION_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), "database", "phone_verifications.json")

class OTPStore:
    @staticmethod
    def _read_data() -> Dict[str, Any]:
        if not os.path.exists(VERIFICATION_FILE):
            os.makedirs(os.path.dirname(VERIFICATION_FILE), exist_ok=True)
            with open(VERIFICATION_FILE, "w") as f:
                json.dump({}, f)
            return {}
        try:
            with open(VERIFICATION_FILE, "r") as f:
                return json.load(f)
        except Exception:
            return {}

    @staticmethod
    def _write_data(data: Dict[str, Any]):
        os.makedirs(os.path.dirname(VERIFICATION_FILE), exist_ok=True)
        with open(VERIFICATION_FILE, "w") as f:
            json.dump(data, f, indent=2)

    @classmethod
    def save_otp(cls, phone: str, otp: str):
        data = cls._read_data()
        data[phone] = {
            "otp": otp,
            "expires_at": time.time() + 300,  # 5 minutes expiration
            "verified": False
        }
        cls._write_data(data)

    @classmethod
    def verify_otp(cls, phone: str, otp: str) -> bool:
        data = cls._read_data()
        entry = data.get(phone)
        if not entry:
            return False
        if entry["otp"] == otp and entry["expires_at"] > time.time() and not entry["verified"]:
            entry["verified"] = True
            cls._write_data(data)
            return True
        return False

async def send_otp_sms(phone: str, otp: str) -> bool:
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN or not settings.TWILIO_FROM_NUMBER:
        # Fallback developer log simulation
        print(f"[Twilio Simulation] SMS sent to {phone} with OTP: {otp}")
        return True

    url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
    auth = (settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
    data = {
        "From": settings.TWILIO_FROM_NUMBER,
        "To": phone,
        "Body": f"Your StoreReady verification code is {otp}. It will expire in 5 minutes.",
    }

    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(url, auth=auth, data=data)
            response.raise_for_status()
            return True
        except Exception as e:
            print(f"Twilio API request failed: {str(e)}")
            # Development fallback mode
            if settings.ENVIRONMENT == "development":
                print(f"[Twilio Fallback] Twilio error. SMS sent to {phone} with OTP: {otp}")
                return True
            raise e
