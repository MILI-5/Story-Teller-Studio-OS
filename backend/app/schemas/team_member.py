
from datetime import date, datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
)


EmploymentType = Literal[
    "Full-time",
    "Part-time",
    "Freelance",
    "Contract",
]

AvailabilityStatus = Literal[
    "Available",
    "Busy",
    "Unavailable",
]

EmploymentStatus = Literal[
    "Active",
    "Inactive",
]


class TeamMemberCreate(BaseModel):
    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    email: EmailStr

    phone: str = Field(
        min_length=7,
        max_length=30,
    )

    role: str = Field(
        min_length=2,
        max_length=100,
    )

    specialization: str | None = Field(
        default=None,
        max_length=200,
    )

    employment_type: EmploymentType = "Full-time"

    availability_status: AvailabilityStatus = "Available"

    employment_status: EmploymentStatus = "Active"

    joined_date: date | None = None

    notes: str | None = None


class TeamMemberUpdate(BaseModel):
    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )

    email: EmailStr | None = None

    phone: str | None = Field(
        default=None,
        min_length=7,
        max_length=30,
    )

    role: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    specialization: str | None = Field(
        default=None,
        max_length=200,
    )

    employment_type: EmploymentType | None = None

    availability_status: AvailabilityStatus | None = None

    employment_status: EmploymentStatus | None = None

    joined_date: date | None = None

    notes: str | None = None


class TeamMemberStatusUpdate(BaseModel):
    availability_status: AvailabilityStatus | None = None

    employment_status: EmploymentStatus | None = None


class TeamMemberResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    phone: str
    role: str
    specialization: str | None
    employment_type: str
    availability_status: str
    employment_status: str
    joined_date: date | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
