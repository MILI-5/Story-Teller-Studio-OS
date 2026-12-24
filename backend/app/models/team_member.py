
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Date,
    DateTime,
)

from app.db.session import Base


class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    # Basic information
    full_name = Column(
        String(150),
        nullable=False,
        index=True,
    )

    email = Column(
        String(150),
        unique=True,
        nullable=False,
        index=True,
    )

    phone = Column(
        String(30),
        nullable=False,
    )

    # Professional information
    role = Column(
        String(100),
        nullable=False,
    )

    specialization = Column(
        String(200),
        nullable=True,
    )

    employment_type = Column(
        String(50),
        nullable=False,
        default="Full-time",
    )

    # Availability and status
    availability_status = Column(
        String(50),
        nullable=False,
        default="Available",
        index=True,
    )

    employment_status = Column(
        String(50),
        nullable=False,
        default="Active",
        index=True,
    )

    # Additional information
    joined_date = Column(
        Date,
        nullable=True,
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
