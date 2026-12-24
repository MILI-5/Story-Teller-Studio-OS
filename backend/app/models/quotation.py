from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
)

from app.db.session import Base


class Quotation(Base):
    __tablename__ = "quotations"

    id = Column(Integer, primary_key=True, index=True)

    quotation_number = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True,
    )

    client_id = Column(
        Integer,
        ForeignKey("clients.id"),
        nullable=False,
        index=True,
    )

    title = Column(String(150), nullable=False)
    service_type = Column(String(100), nullable=False)

    event_date = Column(Date, nullable=True)
    location = Column(String(200), nullable=True)

    subtotal = Column(
        Numeric(12, 2),
        nullable=False,
        default=0,
    )

    discount = Column(
        Numeric(12, 2),
        nullable=False,
        default=0,
    )

    tax_percentage = Column(
        Numeric(5, 2),
        nullable=False,
        default=0,
    )

    tax_amount = Column(
        Numeric(12, 2),
        nullable=False,
        default=0,
    )

    total_amount = Column(
        Numeric(12, 2),
        nullable=False,
        default=0,
    )

    valid_until = Column(Date, nullable=True)

    status = Column(
        String(30),
        nullable=False,
        default="Draft",
        index=True,
    )

    notes = Column(Text, nullable=True)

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