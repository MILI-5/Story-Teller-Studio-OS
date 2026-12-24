
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.db.session import get_db
from app.models.booking import Booking
from app.models.client import Client
from app.models.quotation import Quotation
from app.schemas.booking import (
    BookingCreate,
    BookingUpdate,
    BookingStatusUpdate,
    BookingResponse,
)


router = APIRouter(
    prefix="/api/bookings",
    tags=["Bookings"],
)


VALID_STATUSES = {
    "Confirmed",
    "Tentative",
    "In Progress",
    "Completed",
    "Cancelled",
}


def calculate_balance(total_amount, advance_amount):
    total = Decimal(str(total_amount or 0))
    advance = Decimal(str(advance_amount or 0))

    if total < 0 or advance < 0:
        raise HTTPException(
            status_code=400,
            detail="Payment amounts cannot be negative.",
        )

    if advance > total:
        raise HTTPException(
            status_code=400,
            detail="Advance amount cannot exceed total amount.",
        )

    return (total - advance).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )


def generate_booking_number(booking_id: int):
    today = datetime.now().strftime("%Y%m%d")
    return f"BK-{today}-{booking_id:04d}"


def get_booking_or_404(db: Session, booking_id: int):
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id)
        .first()
    )

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found.",
        )

    return booking


def validate_client(db: Session, client_id: int):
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

    return client


def validate_quotation(
    db: Session,
    quotation_id: int | None,
    client_id: int,
):
    if quotation_id is None:
        return None

    quotation = (
        db.query(Quotation)
        .filter(Quotation.id == quotation_id)
        .first()
    )

    if not quotation:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found.",
        )

    if quotation.client_id != client_id:
        raise HTTPException(
            status_code=400,
            detail="The selected quotation does not belong to this client.",
        )

    if quotation.status != "Accepted":
        raise HTTPException(
            status_code=400,
            detail="Only accepted quotations can be linked to a booking.",
        )

    return quotation


@router.get("/", response_model=list[BookingResponse])
def get_bookings(
    search: str | None = Query(default=None),
    status: str | None = Query(default=None),
    client_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Booking)

    if search:
        search_term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Booking.booking_number.ilike(search_term),
                Booking.title.ilike(search_term),
                Booking.service_type.ilike(search_term),
                Booking.venue.ilike(search_term),
                Booking.location.ilike(search_term),
            )
        )

    if status:
        query = query.filter(Booking.status == status)

    if client_id:
        query = query.filter(Booking.client_id == client_id)

    return query.order_by(
        Booking.event_date.asc(),
        Booking.start_time.asc(),
    ).all()


@router.post("/", response_model=BookingResponse, status_code=201)
def create_booking(
    booking_data: BookingCreate,
    db: Session = Depends(get_db),
):
    validate_client(db, booking_data.client_id)

    validate_quotation(
        db,
        booking_data.quotation_id,
        booking_data.client_id,
    )

    balance = calculate_balance(
        booking_data.total_amount,
        booking_data.advance_amount,
    )

    booking = Booking(
        booking_number=f"TEMP-{uuid4().hex}",
        client_id=booking_data.client_id,
        quotation_id=booking_data.quotation_id,
        title=booking_data.title,
        service_type=booking_data.service_type,
        event_date=booking_data.event_date,
        start_time=booking_data.start_time,
        end_time=booking_data.end_time,
        venue=booking_data.venue,
        location=booking_data.location,
        total_amount=booking_data.total_amount,
        advance_amount=booking_data.advance_amount,
        balance_amount=balance,
        status="Confirmed",
        notes=booking_data.notes,
    )

    try:
        db.add(booking)
        db.flush()

        booking.booking_number = generate_booking_number(
            booking.id
        )

        db.commit()
        db.refresh(booking)

        return booking

    except Exception:
        db.rollback()
        raise


@router.get("/{booking_id}", response_model=BookingResponse)
def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
):
    return get_booking_or_404(db, booking_id)


@router.put("/{booking_id}", response_model=BookingResponse)
def update_booking(
    booking_id: int,
    booking_data: BookingUpdate,
    db: Session = Depends(get_db),
):
    booking = get_booking_or_404(db, booking_id)

    if booking.status in {"Completed", "Cancelled"}:
        raise HTTPException(
            status_code=400,
            detail="Completed or cancelled bookings cannot be edited.",
        )

    update_data = booking_data.model_dump(exclude_unset=True)

    final_client_id = update_data.get(
        "client_id",
        booking.client_id,
    )

    final_quotation_id = update_data.get(
        "quotation_id",
        booking.quotation_id,
    )

    validate_client(db, final_client_id)

    validate_quotation(
        db,
        final_quotation_id,
        final_client_id,
    )

    final_total = update_data.get(
        "total_amount",
        booking.total_amount,
    )

    final_advance = update_data.get(
        "advance_amount",
        booking.advance_amount,
    )

    final_start = update_data.get(
        "start_time",
        booking.start_time,
    )

    final_end = update_data.get(
        "end_time",
        booking.end_time,
    )

    if final_start is not None and final_end is not None:
        if final_end <= final_start:
            raise HTTPException(
                status_code=400,
                detail="End time must be later than start time.",
            )

    balance = calculate_balance(
        final_total,
        final_advance,
    )

    try:
        for field, value in update_data.items():
            setattr(booking, field, value)

        booking.balance_amount = balance
        booking.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(booking)

        return booking

    except Exception:
        db.rollback()
        raise


@router.patch(
    "/{booking_id}/status",
    response_model=BookingResponse,
)
def update_booking_status(
    booking_id: int,
    status_data: BookingStatusUpdate,
    db: Session = Depends(get_db),
):
    booking = get_booking_or_404(db, booking_id)

    if status_data.status not in VALID_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Invalid booking status.",
        )

    try:
        booking.status = status_data.status
        booking.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(booking)

        return booking

    except Exception:
        db.rollback()
        raise


@router.delete("/{booking_id}")
def delete_booking(
    booking_id: int,
    db: Session = Depends(get_db),
):
    booking = get_booking_or_404(db, booking_id)

    if booking.status != "Cancelled":
        raise HTTPException(
            status_code=400,
            detail="Only cancelled bookings can be deleted.",
        )

    try:
        db.delete(booking)
        db.commit()

        return {
            "message": "Booking deleted successfully."
        }

    except Exception:
        db.rollback()
        raise
