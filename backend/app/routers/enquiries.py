
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.db.session import get_db
from app.models.enquiry import Enquiry
from app.models.client import Client

from app.schemas.enquiry import (
    EnquiryCreate,
    EnquiryUpdate,
    EnquiryResponse,
    EnquiryStatusUpdate,
)

router = APIRouter(prefix="/api/enquiries", tags=["Enquiries"])

VALID_STATUSES = {
    "New",
    "Contacted",
    "Discussion",
    "Quotation Sent",
    "Converted",
    "Lost",
}


@router.get("/", response_model=list[EnquiryResponse])
def get_enquiries(
    search: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Enquiry)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Enquiry.client_name.ilike(term),
                Enquiry.phone.ilike(term),
                Enquiry.email.ilike(term),
                Enquiry.service_type.ilike(term),
                Enquiry.location.ilike(term),
            )
        )

    if status and status != "All":
        if status not in VALID_STATUSES:
            raise HTTPException(400, "Invalid enquiry status")
        query = query.filter(Enquiry.status == status)

    return query.order_by(Enquiry.created_at.desc()).all()


@router.post("/", response_model=EnquiryResponse, status_code=201)
def create_enquiry(
    payload: EnquiryCreate,
    db: Session = Depends(get_db),
):
    enquiry = Enquiry(**payload.model_dump())

    try:
        db.add(enquiry)
        db.commit()
        db.refresh(enquiry)
        return enquiry
    except Exception:
        db.rollback()
        raise HTTPException(500, "Could not create enquiry")


@router.get("/{enquiry_id}", response_model=EnquiryResponse)
def get_enquiry(
    enquiry_id: int,
    db: Session = Depends(get_db),
):
    enquiry = db.query(Enquiry).filter(
        Enquiry.id == enquiry_id
    ).first()

    if not enquiry:
        raise HTTPException(404, "Enquiry not found")

    return enquiry


@router.put("/{enquiry_id}", response_model=EnquiryResponse)
def update_enquiry(
    enquiry_id: int,
    payload: EnquiryUpdate,
    db: Session = Depends(get_db),
):
    enquiry = db.query(Enquiry).filter(
        Enquiry.id == enquiry_id
    ).first()

    if not enquiry:
        raise HTTPException(404, "Enquiry not found")

    if enquiry.status == "Converted":
        raise HTTPException(
            400,
            "Converted enquiries cannot be edited"
        )

    updates = payload.model_dump(exclude_unset=True)

    for key, value in updates.items():
        setattr(enquiry, key, value)

    try:
        db.commit()
        db.refresh(enquiry)
        return enquiry
    except Exception:
        db.rollback()
        raise HTTPException(500, "Could not update enquiry")


@router.patch("/{enquiry_id}/status", response_model=EnquiryResponse)
def update_enquiry_status(
    enquiry_id: int,
    payload: EnquiryStatusUpdate,
    db: Session = Depends(get_db),
):
    enquiry = db.query(Enquiry).filter(
        Enquiry.id == enquiry_id
    ).first()

    if not enquiry:
        raise HTTPException(404, "Enquiry not found")

    enquiry.status = payload.status

    try:
        db.commit()
        db.refresh(enquiry)
        return enquiry
    except Exception:
        db.rollback()
        raise HTTPException(500, "Could not update status")


@router.post("/{enquiry_id}/convert")
def convert_enquiry_to_client(
    enquiry_id: int,
    db: Session = Depends(get_db),
):
    enquiry = db.query(Enquiry).filter(
        Enquiry.id == enquiry_id
    ).first()

    if not enquiry:
        raise HTTPException(404, "Enquiry not found")

    if enquiry.status == "Converted":
        raise HTTPException(
            400,
            "This enquiry has already been converted"
        )

    # Reuse an existing client with the same phone number.
    client = db.query(Client).filter(
        Client.phone == enquiry.phone
    ).first()

    created = False

    if not client:
        notes = (
            f"Converted from enquiry #{enquiry.id}.\n"
            f"Service: {enquiry.service_type}\n"
            f"Event date: {enquiry.event_date or 'Not specified'}\n"
            f"Budget: {enquiry.budget if enquiry.budget is not None else 'Not specified'}\n"
            f"Source: {enquiry.source or 'Not specified'}\n"
            f"Message: {enquiry.message or 'None'}"
        )

        client = Client(
            client_name=enquiry.client_name,
            phone=enquiry.phone,
            email=enquiry.email,
            client_type="Individual",
            address=enquiry.location,
            notes=notes,
            status="Active",
        )

        db.add(client)
        db.flush()
        created = True

    enquiry.status = "Converted"

    try:
        db.commit()
        db.refresh(client)
        db.refresh(enquiry)

        return {
            "message": "Enquiry converted successfully",
            "client_id": client.id,
            "client_name": client.client_name,
            "created_new_client": created,
            "enquiry_id": enquiry.id,
            "status": enquiry.status,
        }

    except Exception:
        db.rollback()
        raise HTTPException(500, "Could not convert enquiry")


@router.delete("/{enquiry_id}")
def delete_enquiry(
    enquiry_id: int,
    db: Session = Depends(get_db),
):
    enquiry = db.query(Enquiry).filter(
        Enquiry.id == enquiry_id
    ).first()

    if not enquiry:
        raise HTTPException(404, "Enquiry not found")

    if enquiry.status == "Converted":
        raise HTTPException(
            400,
            "Converted enquiries cannot be deleted"
        )

    try:
        db.delete(enquiry)
        db.commit()
        return {"message": "Enquiry deleted successfully"}
    except Exception:
        db.rollback()
        raise HTTPException(500, "Could not delete enquiry")
