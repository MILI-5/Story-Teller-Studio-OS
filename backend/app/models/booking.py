
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Date,
    Time,
    DateTime,
    ForeignKey,
    Numeric,
)

from app.db.session import Base


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)

    # Booking identification
    booking_number = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True,
    )

    # Client association
    client_id = Column(
        Integer,
        ForeignKey("clients.id"),
        nullable=False,
        index=True,
    )

    # Optional quotation association
    quotation_id = Column(
        Integer,
        ForeignKey("quotations.id"),
        nullable=True,
        index=True,
    )

    # Booking details
    title = Column(String(150), nullable=False)
    service_type = Column(String(100), nullable=False)

    event_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=True)
    end_time = Column(Time, nullable=True)

    venue = Column(String(250), nullable=True)
    location = Column(String(200), nullable=True)

    # Financial details
    total_amount = Column(
        Numeric(12, 2),
        nullable=False,
        default=0,
    )

    advance_amount = Column(
        Numeric(12, 2),
        nullable=False,
        default=0,
    )

    balance_amount = Column(
        Numeric(12, 2),
        nullable=False,
        default=0,
    )

    # Booking status
    status = Column(
        String(30),
        nullable=False,
        default="Confirmed",
        index=True,
    )

    notes = Column(Text, nullable=True)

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
