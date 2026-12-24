from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


DeliveryStatus = Literal[
    "Preparing",
    "Ready",
    "Delivered",
]


class DeliveryCreate(BaseModel):
    client_id: int = Field(gt=0)
    project_id: int = Field(gt=0)

    title: str = Field(min_length=2, max_length=150)
    description: Optional[str] = None

    delivery_url: Optional[str] = Field(default=None, max_length=1000)
    status: DeliveryStatus = "Preparing"

    delivery_date: Optional[date] = None
    notes: Optional[str] = None


class DeliveryUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = None

    delivery_url: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[DeliveryStatus] = None

    delivery_date: Optional[date] = None
    notes: Optional[str] = None


class DeliveryResponse(BaseModel):
    id: int
    delivery_number: str

    client_id: int
    project_id: int

    title: str
    description: Optional[str]

    delivery_url: Optional[str]
    status: str

    delivery_date: Optional[date]
    notes: Optional[str]

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
