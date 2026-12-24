
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Literal


EnquiryStatus = Literal[
    "New",
    "Contacted",
    "Discussion",
    "Quotation Sent",
    "Converted",
    "Lost",
]


class EnquiryCreate(BaseModel):
    client_name: str = Field(min_length=2, max_length=150)
    phone: str = Field(min_length=7, max_length=20)
    email: EmailStr | None = None

    service_type: str = Field(min_length=2, max_length=100)
    event_date: str | None = None
    location: str | None = None

    budget: int | None = Field(default=None, ge=0)
    message: str | None = None
    source: str = "Website"


class EnquiryUpdate(BaseModel):
    client_name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, min_length=7, max_length=20)
    email: EmailStr | None = None

    service_type: str | None = None
    event_date: str | None = None
    location: str | None = None

    budget: int | None = Field(default=None, ge=0)
    message: str | None = None
    source: str | None = None


class EnquiryStatusUpdate(BaseModel):
    status: EnquiryStatus


class EnquiryResponse(BaseModel):
    id: int
    client_name: str
    phone: str
    email: str | None

    service_type: str
    event_date: str | None
    location: str | None

    budget: int | None
    message: str | None
    status: str
    source: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
