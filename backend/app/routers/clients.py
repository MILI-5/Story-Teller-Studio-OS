
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.client import Client
from app.schemas.client import (
    ClientCreate,
    ClientUpdate,
    ClientResponse,
    ClientStatusUpdate,
)

router = APIRouter(
    prefix="/api/clients",
    tags=["Clients"],
)

VALID_STATUSES = {
    "Active",
    "Inactive",
    "VIP",
}

VALID_CLIENT_TYPES = {
    "Individual",
    "Wedding",
    "Commercial",
    "Corporate",
}


def validate_client_type(client_type: str):
    if client_type not in VALID_CLIENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid client type",
        )


# GET ALL CLIENTS
@router.get("/", response_model=list[ClientResponse])
def get_clients(
    search: str | None = Query(default=None),
    status: str | None = Query(default=None),
    client_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Client)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Client.client_name.ilike(term))
            | (Client.phone.ilike(term))
            | (Client.email.ilike(term))
            | (Client.company_name.ilike(term))
        )

    if status:
        if status not in VALID_STATUSES:
            raise HTTPException(
                status_code=400,
                detail="Invalid client status",
            )
        query = query.filter(Client.status == status)

    if client_type:
        validate_client_type(client_type)
        query = query.filter(
            Client.client_type == client_type
        )

    return query.order_by(Client.created_at.desc()).all()


# CREATE CLIENT
@router.post(
    "/",
    response_model=ClientResponse,
    status_code=201,
)
def create_client(
    payload: ClientCreate,
    db: Session = Depends(get_db),
):
    validate_client_type(payload.client_type)

    client = Client(**payload.model_dump())

    db.add(client)
    db.commit()
    db.refresh(client)

    return client


# GET SINGLE CLIENT
@router.get("/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: int,
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(
        Client.id == client_id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found",
        )

    return client


# UPDATE CLIENT DETAILS
@router.put("/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: int,
    payload: ClientUpdate,
    db: Session = Depends(get_db),
):
    validate_client_type(payload.client_type)

    client = db.query(Client).filter(
        Client.id == client_id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found",
        )

    for field, value in payload.model_dump().items():
        setattr(client, field, value)

    db.commit()
    db.refresh(client)

    return client


# UPDATE CLIENT STATUS
@router.patch(
    "/{client_id}/status",
    response_model=ClientResponse,
)
def update_client_status(
    client_id: int,
    payload: ClientStatusUpdate,
    db: Session = Depends(get_db),
):
    if payload.status not in VALID_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Invalid client status",
        )

    client = db.query(Client).filter(
        Client.id == client_id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found",
        )

    client.status = payload.status

    db.commit()
    db.refresh(client)

    return client
