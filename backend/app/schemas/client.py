
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ClientCreate(BaseModel):
    client_name: str = Field(min_length=2, max_length=150)
    phone: str = Field(min_length=7, max_length=20)

    email: EmailStr | None = None

    client_type: str = "Individual"

    company_name: str | None = Field(
        default=None,
        max_length=150
    )

    address: str | None = Field(
        default=None,
        max_length=250
    )

    notes: str | None = None


class ClientUpdate(BaseModel):
    client_name: str = Field(min_length=2, max_length=150)
    phone: str = Field(min_length=7, max_length=20)

    email: EmailStr | None = None

    client_type: str = "Individual"

    company_name: str | None = None
    address: str | None = None
    notes: str | None = None


class ClientStatusUpdate(BaseModel):
    status: str


class ClientResponse(BaseModel):
    id: int

    client_name: str
    phone: str
    email: EmailStr | None

    client_type: str
    company_name: str | None

    address: str | None
    notes: str | None

    status: str

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
