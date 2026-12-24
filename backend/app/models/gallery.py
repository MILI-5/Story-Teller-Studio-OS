
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.db.session import Base


class Gallery(Base):
    __tablename__ = "galleries"

    id = Column(Integer, primary_key=True, index=True)

    gallery_number = Column(
        String(30),
        unique=True,
        index=True,
        nullable=False,
    )

    project_id = Column(
        Integer,
        ForeignKey("projects.id"),
        nullable=False,
        index=True,
    )

    client_id = Column(
        Integer,
        ForeignKey("clients.id"),
        nullable=False,
        index=True,
    )

    title = Column(String(200), nullable=False)

    description = Column(Text, nullable=True)

    cover_image_url = Column(String(1000), nullable=True)

    share_token = Column(
        String(100),
        unique=True,
        index=True,
        nullable=False,
    )

    access_type = Column(
        String(30),
        nullable=False,
        default="Private",
    )

    status = Column(
        String(30),
        nullable=False,
        default="Draft",
        index=True,
    )

    download_enabled = Column(
        Boolean,
        nullable=False,
        default=False,
    )

    selection_enabled = Column(
        Boolean,
        nullable=False,
        default=True,
    )

    # Client final selection submission tracking
    selections_submitted = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default="0",
    )

    selections_submitted_at = Column(
        DateTime,
        nullable=True,
    )

    expires_at = Column(DateTime, nullable=True)

    published_at = Column(DateTime, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    # Relationships
    project = relationship("Project")

    client = relationship("Client")

    media_items = relationship(
        "GalleryMedia",
        back_populates="gallery",
        cascade="all, delete-orphan",
        order_by="GalleryMedia.sort_order",
    )


class GalleryMedia(Base):
    __tablename__ = "gallery_media"

    id = Column(Integer, primary_key=True, index=True)

    gallery_id = Column(
        Integer,
        ForeignKey("galleries.id"),
        nullable=False,
        index=True,
    )

    title = Column(String(200), nullable=True)

    media_url = Column(String(1000), nullable=False)

    thumbnail_url = Column(String(1000), nullable=True)

    media_type = Column(
        String(20),
        nullable=False,
        default="Photo",
    )

    sort_order = Column(
        Integer,
        nullable=False,
        default=0,
    )

    is_featured = Column(
        Boolean,
        nullable=False,
        default=False,
    )

    is_selected = Column(
        Boolean,
        nullable=False,
        default=False,
    )

    selection_note = Column(Text, nullable=True)

    # Admin-side selection review tracking
    selection_reviewed = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default="0",
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    gallery = relationship(
        "Gallery",
        back_populates="media_items",
    )
