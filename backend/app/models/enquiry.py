
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, Text, DateTime

from app.db.session import Base


class Enquiry(Base):
    __tablename__ = "enquiries"

    id = Column(Integer, primary_key=True, index=True)

    client_name = Column(String(150), nullable=False)
    phone = Column(String(20), nullable=False, index=True)
    email = Column(String(150), nullable=True)

    service_type = Column(String(100), nullable=False)
    event_date = Column(String(30), nullable=True)
    location = Column(String(150), nullable=True)

    budget = Column(Integer, nullable=True)
    message = Column(Text, nullable=True)

    status = Column(
        String(30),
        nullable=False,
        default="New"
    )

    source = Column(String(50), default="Website")

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
