from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Text, Date, DateTime, ForeignKey

from app.db.session import Base


class Delivery(Base):
    __tablename__ = "deliveries"

    id = Column(Integer, primary_key=True, index=True)

    delivery_number = Column(
        String(50), unique=True, nullable=False, index=True
    )

    client_id = Column(
        Integer, ForeignKey("clients.id"), nullable=False, index=True
    )

    project_id = Column(
        Integer, ForeignKey("projects.id"), nullable=False, index=True
    )

    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)

    delivery_url = Column(String(1000), nullable=True)
    status = Column(
        String(30), nullable=False, default="Preparing", index=True
    )

    delivery_date = Column(Date, nullable=True)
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
