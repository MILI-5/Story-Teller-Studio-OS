from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


PaymentMethod = Literal[
    "Cash",
    "UPI",
    "Bank Transfer",
    "Card",
]

PaymentStatus = Literal[
    "Completed",
    "Pending",
    "Failed",
]


class PaymentCreate(BaseModel):
    booking_id: int = Field(gt=0)
    amount: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2,
    )
    payment_method: PaymentMethod
    payment_date: date
    transaction_reference: str | None = Field(
        default=None,
        max_length=150,
    )
    status: PaymentStatus = "Completed"
    notes: str | None = None


class PaymentUpdate(BaseModel):
    amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2,
    )
    payment_method: PaymentMethod | None = None
    payment_date: date | None = None
    transaction_reference: str | None = Field(
        default=None,
        max_length=150,
    )
    status: PaymentStatus | None = None
    notes: str | None = None


class PaymentResponse(BaseModel):
    id: int
    payment_number: str
    booking_id: int
    client_id: int
    amount: Decimal
    payment_method: str
    payment_date: date
    transaction_reference: str | None
    status: str
    notes: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)