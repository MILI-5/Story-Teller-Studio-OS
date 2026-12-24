from datetime import date, datetime
from decimal import Decimal
from typing import Optional, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


QuotationStatus = Literal[
    "Draft",
    "Sent",
    "Accepted",
    "Rejected",
    "Expired",
]


class QuotationCreate(BaseModel):
    client_id: int = Field(gt=0)

    title: str = Field(min_length=2, max_length=150)
    service_type: str = Field(min_length=2, max_length=100)

    event_date: Optional[date] = None
    location: Optional[str] = Field(default=None, max_length=200)

    subtotal: Decimal = Field(
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    discount: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    tax_percentage: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )

    valid_until: Optional[date] = None
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_quotation(self):
        if self.discount > self.subtotal:
            raise ValueError("Discount cannot exceed subtotal.")

        if (
            self.event_date is not None
            and self.valid_until is not None
            and self.valid_until < self.event_date
        ):
            raise ValueError(
                "Quotation validity date cannot be before the event date."
            )

        return self


class QuotationUpdate(BaseModel):
    client_id: Optional[int] = Field(default=None, gt=0)

    title: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=150,
    )

    service_type: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    event_date: Optional[date] = None
    location: Optional[str] = Field(default=None, max_length=200)

    subtotal: Optional[Decimal] = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    discount: Optional[Decimal] = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    tax_percentage: Optional[Decimal] = Field(
        default=None,
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )

    valid_until: Optional[date] = None
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_update_fields(self):
        required_fields = (
            "client_id",
            "title",
            "service_type",
            "subtotal",
            "discount",
            "tax_percentage",
        )

        for field_name in required_fields:
            if (
                field_name in self.model_fields_set
                and getattr(self, field_name) is None
            ):
                raise ValueError(
                    f"{field_name.replace('_', ' ').capitalize()} cannot be null."
                )

        if (
            self.subtotal is not None
            and self.discount is not None
            and self.discount > self.subtotal
        ):
            raise ValueError("Discount cannot exceed subtotal.")

        if (
            self.event_date is not None
            and self.valid_until is not None
            and self.valid_until < self.event_date
        ):
            raise ValueError(
                "Quotation validity date cannot be before the event date."
            )

        return self


class QuotationStatusUpdate(BaseModel):
    status: QuotationStatus


class QuotationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    quotation_number: str
    client_id: int

    title: str
    service_type: str

    event_date: Optional[date]
    location: Optional[str]

    subtotal: Decimal
    discount: Decimal
    tax_percentage: Decimal
    tax_amount: Decimal
    total_amount: Decimal

    valid_until: Optional[date]
    status: str
    notes: Optional[str]

    created_at: datetime
    updated_at: datetime