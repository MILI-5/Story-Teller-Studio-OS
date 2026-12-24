from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.delivery import Delivery
from app.models.client import Client
from app.models.project import Project
from app.schemas.delivery import (
    DeliveryCreate,
    DeliveryUpdate,
    DeliveryResponse,
)


router = APIRouter(
    prefix="/api/deliveries",
    tags=["Deliveries"],
)


@router.get("/", response_model=list[DeliveryResponse])
def get_deliveries(
    search: str | None = Query(default=None),
    status: str | None = Query(default=None),
    client_id: int | None = Query(default=None, gt=0),
    project_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    query = db.query(Delivery)

    if search:
        term = f"%{search}%"
        query = query.filter(
            Delivery.delivery_number.ilike(term)
            | Delivery.title.ilike(term)
        )

    if status:
        query = query.filter(Delivery.status == status)

    if client_id:
        query = query.filter(Delivery.client_id == client_id)

    if project_id:
        query = query.filter(Delivery.project_id == project_id)

    return query.order_by(Delivery.created_at.desc()).all()


@router.post("/", response_model=DeliveryResponse, status_code=201)
def create_delivery(
    delivery_data: DeliveryCreate,
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(
        Client.id == delivery_data.client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found.")

    project = db.query(Project).filter(
        Project.id == delivery_data.project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    if project.client_id != delivery_data.client_id:
        raise HTTPException(
            status_code=400,
            detail="Project does not belong to the selected client.",
        )

    if delivery_data.status == "Delivered" and not delivery_data.delivery_url:
        raise HTTPException(
            status_code=422,
            detail="A delivery URL is required before marking as Delivered.",
        )

    delivery = Delivery(
        **delivery_data.model_dump(),
        delivery_number=f"TEMP-{uuid4().hex}",
    )

    try:
        db.add(delivery)
        db.flush()

        delivery.delivery_number = (
            f"DLV-{datetime.now().strftime('%Y%m%d')}-{delivery.id:04d}"
        )

        db.commit()
        db.refresh(delivery)
        return delivery

    except Exception:
        db.rollback()
        raise


@router.get("/{delivery_id}", response_model=DeliveryResponse)
def get_delivery(
    delivery_id: int,
    db: Session = Depends(get_db),
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found.")

    return delivery


@router.put("/{delivery_id}", response_model=DeliveryResponse)
def update_delivery(
    delivery_id: int,
    delivery_data: DeliveryUpdate,
    db: Session = Depends(get_db),
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found.")

    updates = delivery_data.model_dump(exclude_unset=True)

    final_status = updates.get("status", delivery.status)
    final_url = updates.get("delivery_url", delivery.delivery_url)

    if final_status == "Delivered" and not final_url:
        raise HTTPException(
            status_code=422,
            detail="A delivery URL is required before marking as Delivered.",
        )

    for field, value in updates.items():
        setattr(delivery, field, value)

    try:
        db.commit()
        db.refresh(delivery)
        return delivery

    except Exception:
        db.rollback()
        raise


@router.delete("/{delivery_id}")
def delete_delivery(
    delivery_id: int,
    db: Session = Depends(get_db),
):
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found.")

    db.delete(delivery)
    db.commit()

    return {"message": "Delivery deleted successfully."}
