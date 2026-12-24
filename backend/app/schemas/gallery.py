
from datetime import datetime
from typing import Literal, Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


GalleryStatus = Literal[
    "Draft",
    "Published",
    "Archived",
]

GalleryAccessType = Literal[
    "Private",
    "Password Protected",
    "Public",
]

GalleryMediaType = Literal[
    "Photo",
    "Video",
]


class GalleryMediaCreate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    media_url: str = Field(min_length=1, max_length=1000)
    thumbnail_url: Optional[str] = Field(default=None, max_length=1000)
    media_type: GalleryMediaType = "Photo"
    sort_order: int = Field(default=0, ge=0)
    is_featured: bool = False


class GalleryMediaUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    media_url: Optional[str] = Field(default=None, min_length=1, max_length=1000)
    thumbnail_url: Optional[str] = Field(default=None, max_length=1000)
    media_type: Optional[GalleryMediaType] = None
    sort_order: Optional[int] = Field(default=None, ge=0)
    is_featured: Optional[bool] = None
    is_selected: Optional[bool] = None
    selection_note: Optional[str] = None

    selection_reviewed: Optional[bool] = None


class GalleryMediaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    gallery_id: int
    title: Optional[str]
    media_url: str
    thumbnail_url: Optional[str]
    media_type: str
    sort_order: int
    is_featured: bool
    is_selected: bool
    selection_note: Optional[str]
    selection_reviewed: bool = False
    created_at: datetime


class GalleryCreate(BaseModel):
    project_id: int = Field(gt=0)
    client_id: int = Field(gt=0)
    title: str = Field(min_length=2, max_length=200)
    description: Optional[str] = None
    cover_image_url: Optional[str] = Field(default=None, max_length=1000)
    access_type: GalleryAccessType = "Private"
    status: GalleryStatus = "Draft"
    download_enabled: bool = False
    selection_enabled: bool = True
    expires_at: Optional[datetime] = None
    media_items: list[GalleryMediaCreate] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_gallery_dates(self):
        if self.expires_at is not None:
            if self.expires_at <= datetime.now(self.expires_at.tzinfo):
                raise ValueError("Gallery expiry must be in the future.")

        if self.status == "Published" and not self.media_items:
            raise ValueError(
                "A gallery must contain at least one media item before publishing."
            )

        return self


class GalleryUpdate(BaseModel):
    project_id: Optional[int] = Field(default=None, gt=0)
    client_id: Optional[int] = Field(default=None, gt=0)
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = None
    cover_image_url: Optional[str] = Field(default=None, max_length=1000)
    access_type: Optional[GalleryAccessType] = None
    download_enabled: Optional[bool] = None
    selection_enabled: Optional[bool] = None
    expires_at: Optional[datetime] = None


class GalleryStatusUpdate(BaseModel):
    status: GalleryStatus


class GalleryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    gallery_number: str
    project_id: int
    client_id: int
    title: str
    description: Optional[str]
    cover_image_url: Optional[str]
    share_token: str
    access_type: str
    status: str
    download_enabled: bool
    selection_enabled: bool

    # Client final selection submission tracking
    selections_submitted: bool = False
    selections_submitted_at: Optional[datetime] = None

    expires_at: Optional[datetime]
    published_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    media_items: list[GalleryMediaResponse] = Field(default_factory=list)


# =========================================
# CLIENT-FACING GALLERY SCHEMAS
# =========================================

class ClientGalleryMediaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: Optional[str]
    media_url: str
    thumbnail_url: Optional[str]
    media_type: str
    sort_order: int
    is_featured: bool
    is_selected: bool
    selection_note: Optional[str]


class ClientGalleryResponse(BaseModel):
    id: int
    gallery_number: str
    title: str
    description: Optional[str]
    cover_image_url: Optional[str]
    download_enabled: bool
    selection_enabled: bool

    # Client final selection submission tracking
    selections_submitted: bool = False
    selections_submitted_at: Optional[datetime] = None

    expires_at: Optional[datetime]
    media_items: list[ClientGalleryMediaResponse] = Field(
        default_factory=list
    )


class GallerySelectionItem(BaseModel):
    media_id: int = Field(gt=0)
    is_selected: bool
    selection_note: Optional[str] = Field(default=None, max_length=2000)


class GallerySelectionSubmit(BaseModel):
    selections: list[GallerySelectionItem] = Field(
        min_length=1,
        max_length=500,
    )


class GallerySelectionResponse(BaseModel):
    message: str
    selected_count: int
