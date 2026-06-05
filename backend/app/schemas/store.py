import uuid
from pydantic import BaseModel, Field

class StoreCreate(BaseModel):
    store_name: str
    store_slug: str

class StoreResponse(BaseModel):
    store_id: uuid.UUID = Field(validation_alias="id")
    store_slug: str

    model_config = {"from_attributes": True, "populate_by_name": True}
