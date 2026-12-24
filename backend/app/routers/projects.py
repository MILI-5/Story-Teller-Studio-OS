
from datetime import date, datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.project import Project
from app.models.client import Client
from app.models.booking import Booking
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectStatusUpdate,
    ProjectResponse,
)


router = APIRouter(
    prefix="/api/projects",
    tags=["Projects"],
)


def validate_project_dates(shoot_date, deadline):
    if shoot_date and deadline and deadline < shoot_date:
        raise HTTPException(
            status_code=422,
            detail="Deadline cannot be before the shoot date.",
        )


def validate_progress_status(status, progress):
    if status == "Completed" and progress != 100:
        raise HTTPException(
            status_code=422,
            detail="Completed projects must have 100% progress.",
        )


# GET ALL PROJECTS
@router.get("/", response_model=list[ProjectResponse])
def get_projects(
    search: str | None = Query(default=None),
    status: str | None = Query(default=None),
    client_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    query = db.query(Project)

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Project.project_number.ilike(search_term))
            | (Project.title.ilike(search_term))
            | (Project.project_type.ilike(search_term))
            | (Project.project_manager.ilike(search_term))
            | (Project.lead_photographer.ilike(search_term))
        )

    if status:
        query = query.filter(Project.status == status)

    if client_id:
        query = query.filter(Project.client_id == client_id)

    return query.order_by(Project.created_at.desc()).all()


# CREATE PROJECT
@router.post("/", response_model=ProjectResponse, status_code=201)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(
        Client.id == project_data.client_id
    ).first()

    if not client:
        raise HTTPException(
            status_code=404,
            detail="Client not found.",
        )

    if project_data.booking_id:
        booking = db.query(Booking).filter(
            Booking.id == project_data.booking_id
        ).first()

        if not booking:
            raise HTTPException(
                status_code=404,
                detail="Booking not found.",
            )

        if booking.client_id != project_data.client_id:
            raise HTTPException(
                status_code=400,
                detail="Booking does not belong to the selected client.",
            )

    validate_project_dates(
        project_data.shoot_date,
        project_data.deadline,
    )

    validate_progress_status(
        project_data.status,
        project_data.progress_percentage,
    )

    project = Project(
        **project_data.model_dump(),
        project_number=f"TEMP-{uuid4().hex}",
    )

    try:
        db.add(project)
        db.flush()

        project.project_number = (
            f"PRJ-{datetime.now().strftime('%Y%m%d')}-{project.id:04d}"
        )

        db.commit()
        db.refresh(project)

        return project

    except Exception:
        db.rollback()
        raise


# GET PROJECT BY ID
@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    return project


# UPDATE PROJECT
@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    if project.status in ["Completed", "Cancelled"]:
        raise HTTPException(
            status_code=400,
            detail="Completed or cancelled projects cannot be edited.",
        )

    updates = project_data.model_dump(exclude_unset=True)

    final_shoot_date = updates.get(
        "shoot_date",
        project.shoot_date,
    )

    final_deadline = updates.get(
        "deadline",
        project.deadline,
    )

    final_status = updates.get("status", project.status)

    final_progress = updates.get(
        "progress_percentage",
        project.progress_percentage,
    )

    validate_project_dates(final_shoot_date, final_deadline)

    validate_progress_status(final_status, final_progress)

    for field, value in updates.items():
        setattr(project, field, value)

    try:
        db.commit()
        db.refresh(project)
        return project

    except Exception:
        db.rollback()
        raise


# UPDATE PROJECT STATUS
@router.patch("/{project_id}/status", response_model=ProjectResponse)
def update_project_status(
    project_id: int,
    status_data: ProjectStatusUpdate,
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    if project.status in ["Completed", "Cancelled"]:
        raise HTTPException(
            status_code=400,
            detail="Completed or cancelled projects cannot be changed.",
        )

    new_progress = (
        status_data.progress_percentage
        if status_data.progress_percentage is not None
        else project.progress_percentage
    )

    if status_data.status == "Completed":
        new_progress = 100

    validate_progress_status(
        status_data.status,
        new_progress,
    )

    project.status = status_data.status
    project.progress_percentage = new_progress

    try:
        db.commit()
        db.refresh(project)
        return project

    except Exception:
        db.rollback()
        raise
