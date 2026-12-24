
from datetime import date
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.db.session import get_db
from app.models.editing_task import EditingTask
from app.models.project import Project
from app.models.team_member import TeamMember

from app.schemas.editing_task import (
    EditingTaskCreate,
    EditingTaskUpdate,
    EditingTaskStatusUpdate,
    EditingTaskResponse,
)


router = APIRouter(
    prefix="/api/editing-tasks",
    tags=["Editing Workflow"],
)


# =========================================
# HELPER FUNCTIONS
# =========================================

def get_task_or_404(
    db: Session,
    task_id: int,
):
    task = (
        db.query(EditingTask)
        .filter(EditingTask.id == task_id)
        .first()
    )

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Editing task not found.",
        )

    return task


def validate_project(
    db: Session,
    project_id: int,
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id)
        .first()
    )

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    if project.status in ["Completed", "Cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Cannot create or assign editing tasks "
                "to a completed or cancelled project."
            ),
        )

    return project


def validate_editor(
    db: Session,
    editor_id: int | None,
):
    if editor_id is None:
        return None

    editor = (
        db.query(TeamMember)
        .filter(TeamMember.id == editor_id)
        .first()
    )

    if not editor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned team member not found.",
        )

    if editor.employment_status != "Active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Cannot assign an editing task "
                "to an inactive team member."
            ),
        )

    return editor


def validate_task_dates(
    received_date: date | None,
    deadline: date | None,
    completed_date: date | None,
):
    if (
        received_date
        and deadline
        and deadline < received_date
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Deadline cannot be before received date.",
        )

    if (
        received_date
        and completed_date
        and completed_date < received_date
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Completed date cannot be before received date.",
        )


def validate_progress(
    task_status: str,
    progress: int,
):
    if task_status == "Completed" and progress != 100:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Completed tasks must have 100% progress.",
        )

    if task_status != "Completed" and progress == 100:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Progress can be 100% only "
                "when status is Completed."
            ),
        )


# =========================================
# GET ALL EDITING TASKS
# =========================================

@router.get(
    "/",
    response_model=list[EditingTaskResponse],
)
def get_editing_tasks(
    search: str | None = Query(default=None),
    status_filter: str | None = Query(
        default=None,
        alias="status",
    ),
    priority: str | None = Query(default=None),
    project_id: int | None = Query(default=None),
    assigned_editor_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(EditingTask)

    if search:
        search_term = f"%{search.strip()}%"

        query = query.filter(
            EditingTask.task_number.ilike(search_term)
            | EditingTask.title.ilike(search_term)
            | EditingTask.editing_type.ilike(search_term)
        )

    if status_filter:
        query = query.filter(
            EditingTask.status == status_filter
        )

    if priority:
        query = query.filter(
            EditingTask.priority == priority
        )

    if project_id is not None:
        query = query.filter(
            EditingTask.project_id == project_id
        )

    if assigned_editor_id is not None:
        query = query.filter(
            EditingTask.assigned_editor_id == assigned_editor_id
        )

    return query.order_by(
        EditingTask.created_at.desc()
    ).all()


# =========================================
# CREATE EDITING TASK
# =========================================

@router.post(
    "/",
    response_model=EditingTaskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_editing_task(
    task_data: EditingTaskCreate,
    db: Session = Depends(get_db),
):
    validate_project(
        db,
        task_data.project_id,
    )

    validate_editor(
        db,
        task_data.assigned_editor_id,
    )

    validate_task_dates(
        task_data.received_date,
        task_data.deadline,
        task_data.completed_date,
    )

    validate_progress(
        task_data.status,
        task_data.progress_percentage,
    )

    task = EditingTask(
        task_number=f"TEMP-{uuid4().hex}",
        **task_data.model_dump(),
    )

    try:
        db.add(task)
        db.flush()

        task.task_number = (
            f"ED-{date.today().strftime('%Y%m%d')}-"
            f"{task.id:04d}"
        )

        db.commit()
        db.refresh(task)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Unable to create editing task "
                "due to a database conflict."
            ),
        )

    return task


# =========================================
# GET EDITING TASK BY ID
# =========================================

@router.get(
    "/{task_id}",
    response_model=EditingTaskResponse,
)
def get_editing_task(
    task_id: int,
    db: Session = Depends(get_db),
):
    return get_task_or_404(
        db,
        task_id,
    )


# =========================================
# UPDATE EDITING TASK
# =========================================

@router.put(
    "/{task_id}",
    response_model=EditingTaskResponse,
)
def update_editing_task(
    task_id: int,
    task_data: EditingTaskUpdate,
    db: Session = Depends(get_db),
):
    task = get_task_or_404(
        db,
        task_id,
    )

    update_data = task_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update fields were provided.",
        )

    # Prevent explicitly supplied null values for
    # fields that are required by the database.
    required_fields = [
        "project_id",
        "title",
        "editing_type",
        "priority",
        "status",
        "progress_percentage",
    ]

    for field in required_fields:
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )

    final_project_id = update_data.get(
        "project_id",
        task.project_id,
    )

    final_editor_id = update_data.get(
        "assigned_editor_id",
        task.assigned_editor_id,
    )

    final_received_date = update_data.get(
        "received_date",
        task.received_date,
    )

    final_deadline = update_data.get(
        "deadline",
        task.deadline,
    )

    final_completed_date = update_data.get(
        "completed_date",
        task.completed_date,
    )

    final_status = update_data.get(
        "status",
        task.status,
    )

    final_progress = update_data.get(
        "progress_percentage",
        task.progress_percentage,
    )

    validate_project(
        db,
        final_project_id,
    )

    validate_editor(
        db,
        final_editor_id,
    )

    if final_status == "Completed":
        final_progress = 100

        if not final_completed_date:
            final_completed_date = date.today()

        update_data["progress_percentage"] = 100
        update_data["completed_date"] = final_completed_date

    validate_task_dates(
        final_received_date,
        final_deadline,
        final_completed_date,
    )

    validate_progress(
        final_status,
        final_progress,
    )

    for field, value in update_data.items():
        setattr(task, field, value)

    try:
        db.commit()
        db.refresh(task)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to update editing task.",
        )

    return task


# =========================================
# UPDATE EDITING TASK STATUS
# =========================================

@router.patch(
    "/{task_id}/status",
    response_model=EditingTaskResponse,
)
def update_editing_task_status(
    task_id: int,
    status_data: EditingTaskStatusUpdate,
    db: Session = Depends(get_db),
):
    task = get_task_or_404(
        db,
        task_id,
    )

    update_data = status_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one status field must be provided.",
        )

    final_status = update_data.get(
        "status",
        task.status,
    )

    final_progress = update_data.get(
        "progress_percentage",
        task.progress_percentage,
    )

    final_completed_date = update_data.get(
        "completed_date",
        task.completed_date,
    )

    if final_status == "Completed":
        final_progress = 100

        if not final_completed_date:
            final_completed_date = date.today()

        update_data["progress_percentage"] = 100
        update_data["completed_date"] = final_completed_date

    validate_progress(
        final_status,
        final_progress,
    )

    validate_task_dates(
        task.received_date,
        task.deadline,
        final_completed_date,
    )

    for field, value in update_data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)

    return task


# =========================================
# DELETE EDITING TASK
# =========================================

@router.delete(
    "/{task_id}",
    status_code=status.HTTP_200_OK,
)
def delete_editing_task(
    task_id: int,
    db: Session = Depends(get_db),
):
    task = get_task_or_404(
        db,
        task_id,
    )

    if task.status != "Cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only cancelled editing tasks can be deleted.",
        )

    db.delete(task)
    db.commit()

    return {
        "message": "Editing task deleted successfully.",
        "id": task_id,
    }
