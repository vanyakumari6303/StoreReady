import re
import uuid
from pydantic import BaseModel, Field, field_validator


class OnboardingRequest(BaseModel):
    """
    Public onboarding request to create a new tenant and its first OWNER user.
    No X-Tenant-ID or authentication required.
    """
    business_name: str = Field(
        ...,
        min_length=2,
        max_length=255,
        description="Name of the business (used to generate tenant slug)"
    )
    category: str = Field(
        default="other",
        description="Business category: fashion, electronics, food, beauty, home, sports, other"
    )
    owner_name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Full name of the business owner"
    )
    owner_email: str = Field(
        ...,
        description="Email address for the owner account"
    )
    owner_password: str = Field(
        ...,
        min_length=8,
        description="Password (min 8 chars, must contain uppercase, lowercase, and digit)"
    )

    @field_validator("owner_password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one digit")
        return v

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        valid_categories = {"fashion", "electronics", "food", "beauty", "home", "sports", "other"}
        if v.lower() not in valid_categories:
            raise ValueError(
                f"Invalid category '{v}'. Must be one of: {', '.join(sorted(valid_categories))}"
            )
        return v.lower()

    @field_validator("owner_email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email address format")
        return v.lower().strip()


class OnboardingResponse(BaseModel):
    """
    Response returned after successful tenant onboarding.
    Contains everything the frontend needs to start using the platform.
    """
    tenant_id: uuid.UUID
    tenant_slug: str
    owner_user_id: uuid.UUID
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

    model_config = {"from_attributes": True}
