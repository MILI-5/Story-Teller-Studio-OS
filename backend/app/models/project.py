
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


class Project(Base):
    __tablename__ = "projects"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    project_number = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True,
    )

    # Client and booking references
    client_id = Column(
        Integer,
        ForeignKey("clients.id"),
        nullable=False,
        index=True,
    )

    booking_id = Column(
        Integer,
        ForeignKey("bookings.id"),
        nullable=True,
        index=True,
    )

    # Project information
    title = Column(
        String(150),
        nullable=False,
    )

    project_type = Column(
        String(100),
        nullable=False,
    )

    description = Column(
        Text,
        nullable=True,
    )

    # Project team
    project_manager = Column(
        String(150),
        nullable=True,
    )

    lead_photographer = Column(
        String(150),
        nullable=True,
    )

    # Schedule
    shoot_date = Column(
        Date,
        nullable=True,
    )

    deadline = Column(
        Date,
        nullable=True,
    )

    location = Column(
        String(200),
        nullable=True,
    )

    # Project tracking
    status = Column(
        String(40),
        nullable=False,
        default="Planning",
        index=True,
    )

    priority = Column(
        String(20),
        nullable=False,
        default="Normal",
    )

    progress_percentage = Column(
        Integer,
        nullable=False,
        default=0,
    )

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
