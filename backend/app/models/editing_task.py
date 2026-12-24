
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Date,
    DateTime,
    ForeignKey,
)

from app.db.session import Base


class EditingTask(Base):
    __tablename__ = "editing_tasks"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    task_number = Column(
        String(30),
        unique=True,
        nullable=False,
        index=True,
    )

    # Project information
    project_id = Column(
        Integer,
        ForeignKey("projects.id"),
        nullable=False,
        index=True,
    )

    title = Column(
        String(200),
        nullable=False,
    )

    editing_type = Column(
        String(100),
        nullable=False,
    )

    # Assignment
    assigned_editor_id = Column(
        Integer,
        ForeignKey("team_members.id"),
        nullable=True,
        index=True,
    )

    priority = Column(
        String(30),
        nullable=False,
        default="Normal",
    )

    # Workflow status
    status = Column(
        String(50),
        nullable=False,
        default="Pending",
        index=True,
    )

    progress_percentage = Column(
        Integer,
        nullable=False,
        default=0,
    )

    # Timeline
    received_date = Column(
        Date,
        nullable=True,
    )

    deadline = Column(
        Date,
        nullable=True,
    )

    completed_date = Column(
        Date,
        nullable=True,
    )

    # Additional information
    notes = Column(
        Text,
        nullable=True,
    )

    # Timestamps
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
