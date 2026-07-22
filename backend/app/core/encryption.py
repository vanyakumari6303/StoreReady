from cryptography.fernet import Fernet
from app.core.config import settings

class FernetCrypt:
    def __init__(self, key: str | None = None):
        self._key = key or settings.INTEGRATIONS_ENCRYPTION_KEY
        self._fernet = Fernet(self._key.encode())

    def encrypt(self, plain_text: str) -> str:
        if not plain_text:
            return ""
        return self._fernet.encrypt(plain_text.encode()).decode()

    def decrypt(self, cipher_text: str) -> str:
        if not cipher_text:
            return ""
        return self._fernet.decrypt(cipher_text.encode()).decode()

_crypt = None

def get_crypt() -> FernetCrypt:
    global _crypt
    if _crypt is None:
        _crypt = FernetCrypt()
    return _crypt

def encrypt_data(plain_text: str) -> str:
    return get_crypt().encrypt(plain_text)

def decrypt_data(cipher_text: str) -> str:
    return get_crypt().decrypt(cipher_text)
