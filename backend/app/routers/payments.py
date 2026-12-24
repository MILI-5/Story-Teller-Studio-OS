
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.payment import Payment
from app.models.booking import Booking
from app.schemas.payment import (
    PaymentCreate,
    PaymentUpdate,
    PaymentResponse,
)


router = APIRouter(
    prefix="/api/payments",
    tags=["Payments"],
)


def get_payment_or_404(db: Session, payment_id: int):
    payment = (
        db.query(Payment)
        .filter(Payment.id == payment_id)
        .first()
    )

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Payment not found.",
        )

    return payment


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


def update_booking_balance(db: Session, booking: Booking):
    completed_payments = (
        db.query(Payment)
        .filter(
            Payment.booking_id == booking.id,
            Payment.status == "Completed",
        )
        .all()
    )

    additional_paid = sum(
        (
            Decimal(str(payment.amount))
            for payment in completed_payments
        ),
        Decimal("0.00"),
    )

    # Preserve the advance already recorded in the booking.
    original_advance = Decimal(
        str(booking.advance_amount or 0)
    )

    total_paid = original_advance + additional_paid
    total = Decimal(str(booking.total_amount or 0))

    if total_paid > total:
        raise HTTPException(
            status_code=400,
            detail="Total payments cannot exceed booking amount.",
        )

    booking.balance_amount = (
        total - total_paid
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )


def generate_payment_number(payment_id: int):
    today = datetime.now().strftime("%Y%m%d")
    return f"PAY-{today}-{payment_id:04d}"


@router.get("/", response_model=list[PaymentResponse])
def get_payments(
    search: str | None = None,
    booking_id: int | None = None,
    client_id: int | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Payment)

    if search:
        term = f"%{search}%"
        query = query.filter(
            Payment.payment_number.ilike(term)
            | Payment.transaction_reference.ilike(term)
        )

    if booking_id:
        query = query.filter(
            Payment.booking_id == booking_id
        )

    if client_id:
        query = query.filter(
            Payment.client_id == client_id
        )

    if status:
        query = query.filter(
            Payment.status == status
        )

    return query.order_by(
        Payment.payment_date.desc(),
        Payment.id.desc(),
    ).all()


@router.post(
    "/",
    response_model=PaymentResponse,
    status_code=201,
)
def create_payment(
    payment_data: PaymentCreate,
    db: Session = Depends(get_db),
):
    booking = get_booking_or_404(
        db,
        payment_data.booking_id,
    )

    # Assign a temporary unique number because payment_number
    # is non-nullable and the database generates the payment ID.
    payment = Payment(
        payment_number=f"TEMP-{uuid4().hex}",
        booking_id=booking.id,
        client_id=booking.client_id,
        amount=payment_data.amount,
        payment_method=payment_data.payment_method,
        payment_date=payment_data.payment_date,
        transaction_reference=payment_data.transaction_reference,
        status=payment_data.status,
        notes=payment_data.notes,
    )

    try:
        db.add(payment)
        db.flush()

        # Replace the temporary number with the final payment number.
        payment.payment_number = generate_payment_number(
            payment.id
        )

        update_booking_balance(db, booking)

        db.commit()
        db.refresh(payment)

        return payment

    except Exception:
        db.rollback()
        raise


@router.get(
    "/{payment_id}",
    response_model=PaymentResponse,
)
def get_payment(
    payment_id: int,
    db: Session = Depends(get_db),
):
    return get_payment_or_404(db, payment_id)


@router.put(
    "/{payment_id}",
    response_model=PaymentResponse,
)
def update_payment(
    payment_id: int,
    payment_data: PaymentUpdate,
    db: Session = Depends(get_db),
):
    payment = get_payment_or_404(
        db,
        payment_id,
    )

    booking = get_booking_or_404(
        db,
        payment.booking_id,
    )

    update_data = payment_data.model_dump(
        exclude_unset=True
    )

    for field, value in update_data.items():
        setattr(payment, field, value)

    try:
        update_booking_balance(db, booking)

        db.commit()
        db.refresh(payment)

        return payment

    except Exception:
        db.rollback()
        raise


@router.delete("/{payment_id}")
def delete_payment(
    payment_id: int,
    db: Session = Depends(get_db),
):
    payment = get_payment_or_404(
        db,
        payment_id,
    )

    booking = get_booking_or_404(
        db,
        payment.booking_id,
    )

    try:
        db.delete(payment)
        db.flush()

        update_booking_balance(db, booking)

        db.commit()

        return {
            "message": "Payment deleted successfully."
        }

    except Exception:
        db.rollback()
        raise
