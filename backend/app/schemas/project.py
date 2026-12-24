
from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


ProjectStatus = Literal[
    "Planning",
    "Scheduled",
    "Shooting",
    "Editing",
    "Review",
    "Completed",
    "On Hold",
    "Cancelled",
]

ProjectPriority = Literal[
    "Low",
    "Normal",
    "High",
    "Urgent",
]


class ProjectCreate(BaseModel):
    client_id: int = Field(gt=0)
    booking_id: Optional[int] = Field(default=None, gt=0)

    title: str = Field(min_length=2, max_length=150)
    project_type: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None

    project_manager: Optional[str] = Field(default=None, max_length=150)
    lead_photographer: Optional[str] = Field(default=None, max_length=150)

    shoot_date: Optional[date] = None
    deadline: Optional[date] = None
    location: Optional[str] = Field(default=None, max_length=200)

    status: ProjectStatus = "Planning"
    priority: ProjectPriority = "Normal"
    progress_percentage: int = Field(default=0, ge=0, le=100)

    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_dates(self):
        if (
            self.shoot_date
            and self.deadline
            and self.deadline < self.shoot_date
        ):
            raise ValueError("Deadline cannot be before the shoot date.")

        return self


class ProjectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    project_type: Optional[str] = Field(default=None, min_length=2, max_length=100)
    description: Optional[str] = None

    project_manager: Optional[str] = Field(default=None, max_length=150)
    lead_photographer: Optional[str] = Field(default=None, max_length=150)

    shoot_date: Optional[date] = None
    deadline: Optional[date] = None
    location: Optional[str] = Field(default=None, max_length=200)

    status: Optional[ProjectStatus] = None
    priority: Optional[ProjectPriority] = None
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)

    notes: Optional[str] = None


class ProjectStatusUpdate(BaseModel):
    status: ProjectStatus
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ProjectResponse(BaseModel):
    id: int
    project_number: str

    client_id: int
    booking_id: Optional[int]

    title: str
    project_type: str
    description: Optional[str]

    project_manager: Optional[str]
    lead_photographer: Optional[str]

    shoot_date: Optional[date]
    deadline: Optional[date]
    location: Optional[str]

    status: str
    priority: str
    progress_percentage: int

    notes: Optional[str]

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
