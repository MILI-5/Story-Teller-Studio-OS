from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.client import Client
from app.models.quotation import Quotation
from app.schemas.quotation import (
    QuotationCreate,
    QuotationUpdate,
    QuotationStatusUpdate,
    QuotationResponse,
)


router = APIRouter(
    prefix="/api/quotations",
    tags=["Quotations"],
)


VALID_STATUSES = {
    "Draft",
    "Sent",
    "Accepted",
    "Rejected",
    "Expired",
}


def calculate_totals(subtotal, discount, tax_percentage):
    subtotal = Decimal(str(subtotal))
    discount = Decimal(str(discount))
    tax_percentage = Decimal(str(tax_percentage))

    taxable_amount = subtotal - discount

    tax_amount = (
        taxable_amount * tax_percentage / Decimal("100")
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )

    total_amount = (
        taxable_amount + tax_amount
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )

    return tax_amount, total_amount


def generate_quotation_number(quotation_id):
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    return f"QT-{today}-{quotation_id:04d}"


def get_quotation_or_404(db: Session, quotation_id: int):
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

    return quotation


def validate_dates(event_date, valid_until):
    if (
        event_date is not None
        and valid_until is not None
        and valid_until < event_date
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Quotation validity date cannot be before "
                "the event date."
            ),
        )


@router.get("/", response_model=list[QuotationResponse])
def get_quotations(
    search: str | None = Query(default=None),
    status: str | None = Query(default=None),
    client_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    query = db.query(Quotation)

    if search and search.strip():
        search_term = f"%{search.strip()}%"

        query = query.filter(
            (Quotation.quotation_number.ilike(search_term))
            | (Quotation.title.ilike(search_term))
            | (Quotation.service_type.ilike(search_term))
        )

    if status:
        if status not in VALID_STATUSES:
            raise HTTPException(
                status_code=400,
                detail="Invalid quotation status.",
            )

        query = query.filter(
            Quotation.status == status
        )

    if client_id:
        query = query.filter(
            Quotation.client_id == client_id
        )

    return (
        query
        .order_by(Quotation.created_at.desc())
        .all()
    )


@router.post(
    "/",
    response_model=QuotationResponse,
    status_code=201,
)
def create_quotation(
    quotation_data: QuotationCreate,
    db: Session = Depends(get_db),
):
    client = (
        db.query(Client)
        .filter(Client.id == quotation_data.client_id)
        .first()
    )

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found.",
        )

    validate_dates(
        quotation_data.event_date,
        quotation_data.valid_until,
    )

    tax_amount, total_amount = calculate_totals(
        quotation_data.subtotal,
        quotation_data.discount,
        quotation_data.tax_percentage,
    )

    quotation = Quotation(
        quotation_number=f"QT-TEMP-{uuid4().hex}",
        client_id=quotation_data.client_id,
        title=quotation_data.title,
        service_type=quotation_data.service_type,
        event_date=quotation_data.event_date,
        location=quotation_data.location,
        subtotal=quotation_data.subtotal,
        discount=quotation_data.discount,
        tax_percentage=quotation_data.tax_percentage,
        tax_amount=tax_amount,
        total_amount=total_amount,
        valid_until=quotation_data.valid_until,
        notes=quotation_data.notes,
        status="Draft",
    )

    try:
        db.add(quotation)
        db.flush()

        quotation.quotation_number = generate_quotation_number(
            quotation.id
        )

        db.commit()
        db.refresh(quotation)

    except Exception:
        db.rollback()
        raise

    return quotation


@router.get(
    "/{quotation_id}",
    response_model=QuotationResponse,
)
def get_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
):
    return get_quotation_or_404(
        db,
        quotation_id,
    )


@router.put(
    "/{quotation_id}",
    response_model=QuotationResponse,
)
def update_quotation(
    quotation_id: int,
    quotation_data: QuotationUpdate,
    db: Session = Depends(get_db),
):
    quotation = get_quotation_or_404(
        db,
        quotation_id,
    )

    if quotation.status != "Draft":
        raise HTTPException(
            status_code=400,
            detail="Only Draft quotations can be edited.",
        )

    updates = quotation_data.model_dump(
        exclude_unset=True
    )

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No quotation fields were provided for update.",
        )

    if "client_id" in updates:
        client = (
            db.query(Client)
            .filter(Client.id == updates["client_id"])
            .first()
        )

        if not client:
            raise HTTPException(
                status_code=404,
                detail="Client not found.",
            )

    # Validate the final values, combining updated and existing fields.
    final_event_date = updates.get(
        "event_date",
        quotation.event_date,
    )

    final_valid_until = updates.get(
        "valid_until",
        quotation.valid_until,
    )

    validate_dates(
        final_event_date,
        final_valid_until,
    )

    final_subtotal = Decimal(
        str(updates.get("subtotal", quotation.subtotal))
    )

    final_discount = Decimal(
        str(updates.get("discount", quotation.discount))
    )

    final_tax_percentage = Decimal(
        str(
            updates.get(
                "tax_percentage",
                quotation.tax_percentage,
            )
        )
    )

    if final_discount > final_subtotal:
        raise HTTPException(
            status_code=400,
            detail="Discount cannot exceed subtotal.",
        )

    for field, value in updates.items():
        setattr(quotation, field, value)

    tax_amount, total_amount = calculate_totals(
        final_subtotal,
        final_discount,
        final_tax_percentage,
    )

    quotation.tax_amount = tax_amount
    quotation.total_amount = total_amount

    try:
        db.commit()
        db.refresh(quotation)

    except Exception:
        db.rollback()
        raise

    return quotation


@router.patch(
    "/{quotation_id}/status",
    response_model=QuotationResponse,
)
def update_quotation_status(
    quotation_id: int,
    status_data: QuotationStatusUpdate,
    db: Session = Depends(get_db),
):
    quotation = get_quotation_or_404(
        db,
        quotation_id,
    )

    if status_data.status not in VALID_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Invalid quotation status.",
        )

    quotation.status = status_data.status

    try:
        db.commit()
        db.refresh(quotation)

    except Exception:
        db.rollback()
        raise

    return quotation


@router.delete(
    "/{quotation_id}",
    status_code=204,
)
def delete_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
):
    quotation = get_quotation_or_404(
        db,
        quotation_id,
    )

    if quotation.status != "Draft":
        raise HTTPException(
            status_code=400,
            detail="Only Draft quotations can be deleted.",
        )

    try:
        db.delete(quotation)
        db.commit()

    except Exception:
        db.rollback()
        raise

    return None