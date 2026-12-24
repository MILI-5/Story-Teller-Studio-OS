
from datetime import date, datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


EditingType = Literal[
    "Photo Editing",
    "Video Editing",
    "Cinematic Film",
    "Album Design",
    "Color Grading",
    "Retouching",
    "Photo Selection",
    "Other",
]

EditingPriority = Literal[
    "Low",
    "Normal",
    "High",
    "Urgent",
]

EditingStatus = Literal[
    "Pending",
    "Assigned",
    "In Progress",
    "Quality Check",
    "Client Review",
    "Revision",
    "Completed",
    "On Hold",
    "Cancelled",
]


class EditingTaskCreate(BaseModel):
    project_id: int = Field(gt=0)

    title: str = Field(
        min_length=2,
        max_length=200,
    )

    editing_type: EditingType

    assigned_editor_id: int | None = Field(
        default=None,
        gt=0,
    )

    priority: EditingPriority = "Normal"

    status: EditingStatus = "Pending"

    progress_percentage: int = Field(
        default=0,
        ge=0,
        le=100,
    )

    received_date: date | None = None

    deadline: date | None = None

    completed_date: date | None = None

    notes: str | None = None

    @model_validator(mode="after")
    def validate_dates_and_progress(self):
        if (
            self.received_date
            and self.deadline
            and self.deadline < self.received_date
        ):
            raise ValueError(
                "Deadline cannot be before received date."
            )

        if self.status == "Completed":
            self.progress_percentage = 100

            if not self.completed_date:
                self.completed_date = date.today()

        if (
            self.status != "Completed"
            and self.progress_percentage == 100
        ):
            raise ValueError(
                "Progress can be 100% only when status is Completed."
            )

        return self


class EditingTaskUpdate(BaseModel):
    project_id: int | None = Field(
        default=None,
        gt=0,
    )

    title: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )

    editing_type: EditingType | None = None

    assigned_editor_id: int | None = Field(
        default=None,
        gt=0,
    )

    priority: EditingPriority | None = None

    status: EditingStatus | None = None

    progress_percentage: int | None = Field(
        default=None,
        ge=0,
        le=100,
    )

    received_date: date | None = None

    deadline: date | None = None

    completed_date: date | None = None

    notes: str | None = None


class EditingTaskStatusUpdate(BaseModel):
    status: EditingStatus | None = None

    progress_percentage: int | None = Field(
        default=None,
        ge=0,
        le=100,
    )

    completed_date: date | None = None


class EditingTaskResponse(BaseModel):
    id: int

    task_number: str

    project_id: int

    title: str

    editing_type: str

    assigned_editor_id: int | None

    priority: str

    status: str

    progress_percentage: int

    received_date: date | None

    deadline: date | None

    completed_date: date | None

    notes: str | None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
