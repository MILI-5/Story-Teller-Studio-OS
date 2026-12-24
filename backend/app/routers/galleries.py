
import secrets
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session, selectinload

from app.db.session import get_db
from app.models.gallery import Gallery, GalleryMedia
from app.models.project import Project
from app.models.client import Client

from app.schemas.gallery import (
    GalleryCreate,
    GalleryUpdate,
    GalleryStatusUpdate,
    GalleryResponse,
    GalleryMediaCreate,
    GalleryMediaUpdate,
    GalleryMediaResponse,
    ClientGalleryResponse,
    GallerySelectionSubmit,
    GallerySelectionResponse,
)


router = APIRouter(
    prefix="/api/galleries",
    tags=["Client Galleries"],
)


# =========================================
# HELPER FUNCTIONS
# =========================================

def get_gallery_or_404(
    db: Session,
    gallery_id: int,
) -> Gallery:

    gallery = (
        db.query(Gallery)
        .options(selectinload(Gallery.media_items))
        .filter(Gallery.id == gallery_id)
        .first()
    )

    if not gallery:
        raise HTTPException(
            status_code=404,
            detail="Gallery not found.",
        )

    return gallery


def validate_project_and_client(
    db: Session,
    project_id: int,
    client_id: int,
):

    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    client = (
        db.query(Client)
        .filter(Client.id == client_id)
        .first()
    )

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found.",
        )

    if project.client_id != client_id:
        raise HTTPException(
            status_code=400,
            detail="Selected client does not belong to this project.",
        )

    return project, client


def generate_gallery_number(
    db: Session,
    gallery_id: int,
) -> str:

    return (
        f"GL-{datetime.now().strftime('%Y%m%d')}-"
        f"{gallery_id:04d}"
    )


def validate_expiry(expires_at):

    if expires_at is None:
        return

    now = datetime.now(expires_at.tzinfo)

    if expires_at <= now:
        raise HTTPException(
            status_code=400,
            detail="Gallery expiry must be in the future.",
        )


def reset_selection_submission(gallery: Gallery):
    gallery.selections_submitted = False
    gallery.selections_submitted_at = None


# =========================================
# CLIENT GALLERY ACCESS HELPERS
# =========================================

def get_shared_gallery_or_404(
    db: Session,
    share_token: str,
) -> Gallery:

    gallery = (
        db.query(Gallery)
        .options(selectinload(Gallery.media_items))
        .filter(Gallery.share_token == share_token)
        .first()
    )

    if not gallery:
        raise HTTPException(
            status_code=404,
            detail="Gallery not found.",
        )

    if gallery.status != "Published":
        raise HTTPException(
            status_code=403,
            detail="This gallery is not currently available.",
        )

    if gallery.expires_at is not None:

        now = datetime.now(gallery.expires_at.tzinfo)

        if gallery.expires_at <= now:
            raise HTTPException(
                status_code=410,
                detail="This gallery has expired.",
            )

    return gallery


# =========================================
# CLIENT: VIEW SHARED GALLERY
# =========================================

@router.get(
    "/shared/{share_token}",
    response_model=ClientGalleryResponse,
)
def get_shared_gallery(
    share_token: str,
    db: Session = Depends(get_db),
):

    gallery = get_shared_gallery_or_404(
        db,
        share_token,
    )

    return {
        "id": gallery.id,
        "gallery_number": gallery.gallery_number,
        "title": gallery.title,
        "description": gallery.description,
        "cover_image_url": gallery.cover_image_url,
        "download_enabled": gallery.download_enabled,
        "selection_enabled": gallery.selection_enabled,
        "selections_submitted": gallery.selections_submitted,
        "selections_submitted_at": gallery.selections_submitted_at,
        "expires_at": gallery.expires_at,
        "media_items": gallery.media_items,
    }


# =========================================
# CLIENT: DOWNLOAD GALLERY MEDIA
# =========================================

@router.get(
    "/shared/{share_token}/media/{media_id}/download",
)
def download_shared_gallery_media(
    share_token: str,
    media_id: int,
    db: Session = Depends(get_db),
):

    gallery = get_shared_gallery_or_404(
        db,
        share_token,
    )

    if not gallery.download_enabled:
        raise HTTPException(
            status_code=403,
            detail="Downloads are disabled for this gallery.",
        )

    media = (
        db.query(GalleryMedia)
        .filter(
            GalleryMedia.id == media_id,
            GalleryMedia.gallery_id == gallery.id,
        )
        .first()
    )

    if not media:
        raise HTTPException(
            status_code=404,
            detail="Gallery media item not found.",
        )

    if not media.media_url:
        raise HTTPException(
            status_code=404,
            detail="Media file is unavailable.",
        )

    return RedirectResponse(
        url=media.media_url,
        status_code=307,
    )


# =========================================
# CLIENT: SAVE PHOTO SELECTIONS
# =========================================

@router.put(
    "/shared/{share_token}/selections",
    response_model=GallerySelectionResponse,
)
def submit_gallery_selections(
    share_token: str,
    payload: GallerySelectionSubmit,
    db: Session = Depends(get_db),
):

    gallery = get_shared_gallery_or_404(
        db,
        share_token,
    )

    if not gallery.selection_enabled:
        raise HTTPException(
            status_code=403,
            detail="Photo selection is disabled for this gallery.",
        )

    media_ids = [
        item.media_id
        for item in payload.selections
    ]

    if len(media_ids) != len(set(media_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate media IDs are not allowed.",
        )

    media_items = (
        db.query(GalleryMedia)
        .filter(
            GalleryMedia.gallery_id == gallery.id,
            GalleryMedia.id.in_(media_ids),
        )
        .all()
    )

    if len(media_items) != len(media_ids):
        raise HTTPException(
            status_code=400,
            detail=(
                "One or more selected media items "
                "do not belong to this gallery."
            ),
        )

    media_lookup = {
        media.id: media
        for media in media_items
    }

    try:

        selection_changed = False

        for selection in payload.selections:

            media = media_lookup[selection.media_id]

            if media.is_selected != selection.is_selected:
                selection_changed = True
                media.selection_reviewed = False

            if not selection.is_selected:
                media.selection_reviewed = False

            media.is_selected = selection.is_selected
            media.selection_note = selection.selection_note

        if selection_changed:
            reset_selection_submission(gallery)

        db.commit()

    except Exception:
        db.rollback()
        raise

    selected_count = (
        db.query(GalleryMedia)
        .filter(
            GalleryMedia.gallery_id == gallery.id,
            GalleryMedia.is_selected.is_(True),
        )
        .count()
    )

    return GallerySelectionResponse(
        message="Photo selections saved successfully.",
        selected_count=selected_count,
    )


# =========================================
# CLIENT: CONFIRM FINAL SELECTIONS
# =========================================

@router.post(
    "/shared/{share_token}/selections/submit",
    response_model=GallerySelectionResponse,
)
def confirm_final_gallery_selections(
    share_token: str,
    db: Session = Depends(get_db),
):

    gallery = get_shared_gallery_or_404(
        db,
        share_token,
    )

    if not gallery.selection_enabled:
        raise HTTPException(
            status_code=403,
            detail="Photo selection is disabled for this gallery.",
        )

    selected_count = (
        db.query(GalleryMedia)
        .filter(
            GalleryMedia.gallery_id == gallery.id,
            GalleryMedia.is_selected.is_(True),
        )
        .count()
    )

    if selected_count == 0:
        raise HTTPException(
            status_code=400,
            detail="Select at least one photo before submitting final selections.",
        )

    try:

        gallery.selections_submitted = True
        gallery.selections_submitted_at = datetime.utcnow()

        db.commit()
        db.refresh(gallery)

    except Exception:
        db.rollback()
        raise

    return GallerySelectionResponse(
        message="Your final photo selections have been submitted successfully.",
        selected_count=selected_count,
    )


# =========================================
# GET ALL GALLERIES
# =========================================

@router.get(
    "/",
    response_model=list[GalleryResponse],
)
def get_galleries(
    search: str | None = Query(default=None),
    gallery_status: str | None = Query(
        default=None,
        alias="status",
    ),
    project_id: int | None = Query(default=None),
    client_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
):

    query = (
        db.query(Gallery)
        .options(selectinload(Gallery.media_items))
    )

    if search:
        term = f"%{search.strip()}%"

        query = query.filter(
            Gallery.title.ilike(term)
            | Gallery.gallery_number.ilike(term)
        )

    if gallery_status:
        query = query.filter(
            Gallery.status == gallery_status
        )

    if project_id:
        query = query.filter(
            Gallery.project_id == project_id
        )

    if client_id:
        query = query.filter(
            Gallery.client_id == client_id
        )

    return query.order_by(
        Gallery.created_at.desc()
    ).all()


# =========================================
# CREATE GALLERY
# =========================================

@router.post(
    "/",
    response_model=GalleryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_gallery(
    payload: GalleryCreate,
    db: Session = Depends(get_db),
):

    validate_project_and_client(
        db,
        payload.project_id,
        payload.client_id,
    )

    validate_expiry(payload.expires_at)

    gallery = Gallery(
        gallery_number=f"TEMP-{secrets.token_hex(8)}",
        project_id=payload.project_id,
        client_id=payload.client_id,
        title=payload.title,
        description=payload.description,
        cover_image_url=payload.cover_image_url,
        share_token=secrets.token_urlsafe(32),
        access_type=payload.access_type,
        status="Draft",
        download_enabled=payload.download_enabled,
        selection_enabled=payload.selection_enabled,
        expires_at=payload.expires_at,
        selections_submitted=False,
        selections_submitted_at=None,
    )

    db.add(gallery)

    db.flush()

    gallery.gallery_number = generate_gallery_number(
        db,
        gallery.id,
    )

    for item in payload.media_items:

        media = GalleryMedia(
            gallery_id=gallery.id,
            title=item.title,
            media_url=item.media_url,
            thumbnail_url=item.thumbnail_url,
            media_type=item.media_type,
            sort_order=item.sort_order,
            is_featured=item.is_featured,
        )

        db.add(media)

    if payload.status == "Published":

        if not payload.media_items:
            db.rollback()

            raise HTTPException(
                status_code=400,
                detail="Add at least one media item before publishing.",
            )

        gallery.status = "Published"
        gallery.published_at = datetime.utcnow()

    try:
        db.commit()
        db.refresh(gallery)

    except Exception:
        db.rollback()
        raise

    return get_gallery_or_404(db, gallery.id)


# =========================================
# GET GALLERY DETAILS
# =========================================

@router.get(
    "/{gallery_id}",
    response_model=GalleryResponse,
)
def get_gallery(
    gallery_id: int,
    db: Session = Depends(get_db),
):

    return get_gallery_or_404(
        db,
        gallery_id,
    )


# =========================================
# UPDATE GALLERY
# =========================================

@router.put(
    "/{gallery_id}",
    response_model=GalleryResponse,
)
def update_gallery(
    gallery_id: int,
    payload: GalleryUpdate,
    db: Session = Depends(get_db),
):

    gallery = get_gallery_or_404(
        db,
        gallery_id,
    )

    if gallery.status == "Archived":
        raise HTTPException(
            status_code=400,
            detail="Archived galleries cannot be edited.",
        )

    updates = payload.model_dump(
        exclude_unset=True
    )

    final_project_id = updates.get(
        "project_id",
        gallery.project_id,
    )

    final_client_id = updates.get(
        "client_id",
        gallery.client_id,
    )

    validate_project_and_client(
        db,
        final_project_id,
        final_client_id,
    )

    if "expires_at" in updates:
        validate_expiry(updates["expires_at"])

    for field, value in updates.items():
        setattr(gallery, field, value)

    try:
        db.commit()
        db.refresh(gallery)

    except Exception:
        db.rollback()
        raise

    return get_gallery_or_404(db, gallery.id)


# =========================================
# UPDATE GALLERY STATUS
# =========================================

@router.patch(
    "/{gallery_id}/status",
    response_model=GalleryResponse,
)
def update_gallery_status(
    gallery_id: int,
    payload: GalleryStatusUpdate,
    db: Session = Depends(get_db),
):

    gallery = get_gallery_or_404(
        db,
        gallery_id,
    )

    new_status = payload.status

    if gallery.status == "Archived":
        raise HTTPException(
            status_code=400,
            detail="Archived galleries cannot be modified.",
        )

    if new_status == "Published":

        if not gallery.media_items:
            raise HTTPException(
                status_code=400,
                detail="Add at least one media item before publishing.",
            )

        validate_expiry(gallery.expires_at)

        if gallery.published_at is None:
            gallery.published_at = datetime.utcnow()

    gallery.status = new_status

    try:
        db.commit()
        db.refresh(gallery)

    except Exception:
        db.rollback()
        raise

    return get_gallery_or_404(db, gallery.id)


# =========================================
# ADD MEDIA TO GALLERY
# =========================================

@router.post(
    "/{gallery_id}/media",
    response_model=GalleryMediaResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_gallery_media(
    gallery_id: int,
    payload: GalleryMediaCreate,
    db: Session = Depends(get_db),
):

    gallery = get_gallery_or_404(
        db,
        gallery_id,
    )

    if gallery.status == "Archived":
        raise HTTPException(
            status_code=400,
            detail="Cannot add media to an archived gallery.",
        )

    media = GalleryMedia(
        gallery_id=gallery.id,
        title=payload.title,
        media_url=payload.media_url,
        thumbnail_url=payload.thumbnail_url,
        media_type=payload.media_type,
        sort_order=payload.sort_order,
        is_featured=payload.is_featured,
    )

    db.add(media)

    try:
        db.commit()
        db.refresh(media)

    except Exception:
        db.rollback()
        raise

    return media


# =========================================
# UPDATE GALLERY MEDIA
# =========================================

@router.put(
    "/{gallery_id}/media/{media_id}",
    response_model=GalleryMediaResponse,
)
def update_gallery_media(
    gallery_id: int,
    media_id: int,
    payload: GalleryMediaUpdate,
    db: Session = Depends(get_db),
):

    gallery = get_gallery_or_404(
        db,
        gallery_id,
    )

    if gallery.status == "Archived":
        raise HTTPException(
            status_code=400,
            detail="Archived galleries cannot be modified.",
        )

    media = (
        db.query(GalleryMedia)
        .filter(
            GalleryMedia.id == media_id,
            GalleryMedia.gallery_id == gallery_id,
        )
        .first()
    )

    if not media:
        raise HTTPException(
            status_code=404,
            detail="Gallery media item not found.",
        )

    updates = payload.model_dump(
        exclude_unset=True
    )

    if updates.get("selection_reviewed") is True:
        if not media.is_selected:
            raise HTTPException(
                status_code=400,
                detail="Only client-selected media can be reviewed.",
            )

    selection_changed = (
        "is_selected" in updates
        and updates["is_selected"] != media.is_selected
    )

    if selection_changed:
        updates["selection_reviewed"] = False
        reset_selection_submission(gallery)

    if updates.get("is_selected") is False:
        updates["selection_reviewed"] = False

    for field, value in updates.items():
        setattr(media, field, value)

    try:
        db.commit()
        db.refresh(media)

    except Exception:
        db.rollback()
        raise

    return media


# =========================================
# ADMIN: REVIEW CLIENT SELECTION
# =========================================

@router.patch(
    "/{gallery_id}/media/{media_id}/review",
    response_model=GalleryMediaResponse,
)
def review_gallery_selection(
    gallery_id: int,
    media_id: int,
    reviewed: bool = Query(...),
    db: Session = Depends(get_db),
):

    gallery = get_gallery_or_404(
        db,
        gallery_id,
    )

    if gallery.status == "Archived":
        raise HTTPException(
            status_code=400,
            detail="Archived galleries cannot be modified.",
        )

    media = (
        db.query(GalleryMedia)
        .filter(
            GalleryMedia.id == media_id,
            GalleryMedia.gallery_id == gallery_id,
        )
        .first()
    )

    if not media:
        raise HTTPException(
            status_code=404,
            detail="Gallery media item not found.",
        )

    if not media.is_selected:
        raise HTTPException(
            status_code=400,
            detail="Only client-selected media can be reviewed.",
        )

    try:
        media.selection_reviewed = reviewed

        db.commit()
        db.refresh(media)

    except Exception:
        db.rollback()
        raise

    return media


# =========================================
# DELETE GALLERY MEDIA
# =========================================

@router.delete(
    "/{gallery_id}/media/{media_id}",
)
def delete_gallery_media(
    gallery_id: int,
    media_id: int,
    db: Session = Depends(get_db),
):

    gallery = get_gallery_or_404(
        db,
        gallery_id,
    )

    if gallery.status == "Archived":
        raise HTTPException(
            status_code=400,
            detail="Archived galleries cannot be modified.",
        )

    media = (
        db.query(GalleryMedia)
        .filter(
            GalleryMedia.id == media_id,
            GalleryMedia.gallery_id == gallery_id,
        )
        .first()
    )

    if not media:
        raise HTTPException(
            status_code=404,
            detail="Gallery media item not found.",
        )

    try:

        if media.is_selected:
            reset_selection_submission(gallery)

        db.delete(media)
        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Gallery media deleted successfully."
    }


# =========================================
# DELETE GALLERY
# =========================================

@router.delete(
    "/{gallery_id}",
)
def delete_gallery(
    gallery_id: int,
    db: Session = Depends(get_db),
):

    gallery = get_gallery_or_404(
        db,
        gallery_id,
    )

    if gallery.status == "Published":
        raise HTTPException(
            status_code=400,
            detail="Unpublish the gallery before deleting it.",
        )

    try:
        db.delete(gallery)
        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Gallery deleted successfully."
    }
