
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Text, DateTime

from app.db.session import Base


class Client(Base):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True, index=True)

    # Basic client information
    client_name = Column(String(150), nullable=False, index=True)
    phone = Column(String(20), nullable=False, index=True)
    email = Column(String(150), nullable=True, index=True)

    # Client classification
    client_type = Column(
        String(50),
        nullable=False,
        default="Individual"
    )

    company_name = Column(String(150), nullable=True)

    # Address and additional information
    address = Column(String(250), nullable=True)
    notes = Column(Text, nullable=True)

    # Client status
    status = Column(
        String(30),
        nullable=False,
        default="Active",
        index=True
    )

    # Registration timestamp
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )
