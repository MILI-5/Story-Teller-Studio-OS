
from datetime import date, time, datetime
from decimal import Decimal
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


BookingStatus = Literal[
    "Confirmed",
    "Tentative",
    "In Progress",
    "Completed",
    "Cancelled",
]


class BookingCreate(BaseModel):
    client_id: int = Field(gt=0)
    quotation_id: int | None = Field(default=None, gt=0)

    title: str = Field(min_length=2, max_length=150)
    service_type: str = Field(min_length=2, max_length=100)

    event_date: date
    start_time: time | None = None
    end_time: time | None = None

    venue: str | None = Field(default=None, max_length=250)
    location: str | None = Field(default=None, max_length=200)

    total_amount: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    advance_amount: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    notes: str | None = None

    @model_validator(mode="after")
    def validate_booking(self):
        if self.advance_amount > self.total_amount:
            raise ValueError(
                "Advance amount cannot exceed the total amount."
            )

        if (
            self.start_time is not None
            and self.end_time is not None
            and self.end_time <= self.start_time
        ):
            raise ValueError(
                "End time must be later than start time."
            )

        return self


class BookingUpdate(BaseModel):
    client_id: int | None = Field(default=None, gt=0)
    quotation_id: int | None = Field(default=None, gt=0)

    title: str | None = Field(default=None, min_length=2, max_length=150)
    service_type: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    event_date: date | None = None
    start_time: time | None = None
    end_time: time | None = None

    venue: str | None = Field(default=None, max_length=250)
    location: str | None = Field(default=None, max_length=200)

    total_amount: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )
    advance_amount: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    notes: str | None = None

    @model_validator(mode="after")
    def validate_booking(self):
        if (
            self.total_amount is not None
            and self.advance_amount is not None
            and self.advance_amount > self.total_amount
        ):
            raise ValueError(
                "Advance amount cannot exceed the total amount."
            )

        if (
            self.start_time is not None
            and self.end_time is not None
            and self.end_time <= self.start_time
        ):
            raise ValueError(
                "End time must be later than start time."
            )

        return self


class BookingStatusUpdate(BaseModel):
    status: BookingStatus


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_number: str

    client_id: int
    quotation_id: int | None

    title: str
    service_type: str

    event_date: date
    start_time: time | None
    end_time: time | None

    venue: str | None
    location: str | None

    total_amount: Decimal
    advance_amount: Decimal
    balance_amount: Decimal

    status: str
    notes: str | None

    created_at: datetime
    updated_at: datetime
