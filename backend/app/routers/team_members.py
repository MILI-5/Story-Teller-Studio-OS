
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.db.session import get_db
from app.models.team_member import TeamMember
from app.schemas.team_member import (
    TeamMemberCreate,
    TeamMemberUpdate,
    TeamMemberStatusUpdate,
    TeamMemberResponse,
)


router = APIRouter(
    prefix="/api/team-members",
    tags=["Team Management"],
)


def get_team_member_or_404(
    db: Session,
    member_id: int,
):
    member = (
        db.query(TeamMember)
        .filter(TeamMember.id == member_id)
        .first()
    )

    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found.",
        )

    return member


def check_duplicate_email(
    db: Session,
    email: str,
    exclude_id: int | None = None,
):
    query = db.query(TeamMember).filter(
        TeamMember.email == email
    )

    if exclude_id is not None:
        query = query.filter(
            TeamMember.id != exclude_id
        )

    if query.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A team member with this email already exists.",
        )


@router.get(
    "/",
    response_model=list[TeamMemberResponse],
)
def get_team_members(
    search: str | None = Query(default=None),
    availability_status: str | None = Query(default=None),
    employment_status: str | None = Query(default=None),
    role: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(TeamMember)

    if search:
        search_term = f"%{search.strip()}%"

        query = query.filter(
            TeamMember.full_name.ilike(search_term)
            | TeamMember.email.ilike(search_term)
            | TeamMember.phone.ilike(search_term)
            | TeamMember.role.ilike(search_term)
            | TeamMember.specialization.ilike(search_term)
        )

    if availability_status:
        query = query.filter(
            TeamMember.availability_status
            == availability_status
        )

    if employment_status:
        query = query.filter(
            TeamMember.employment_status
            == employment_status
        )

    if role:
        query = query.filter(
            TeamMember.role == role
        )

    return query.order_by(
        TeamMember.created_at.desc()
    ).all()


@router.post(
    "/",
    response_model=TeamMemberResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_team_member(
    member_data: TeamMemberCreate,
    db: Session = Depends(get_db),
):
    check_duplicate_email(
        db,
        str(member_data.email),
    )

    member = TeamMember(
        **member_data.model_dump()
    )

    try:
        db.add(member)
        db.commit()
        db.refresh(member)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A team member with this email already exists.",
        )

    return member


@router.get(
    "/{member_id}",
    response_model=TeamMemberResponse,
)
def get_team_member(
    member_id: int,
    db: Session = Depends(get_db),
):
    return get_team_member_or_404(
        db,
        member_id,
    )


@router.put(
    "/{member_id}",
    response_model=TeamMemberResponse,
)
def update_team_member(
    member_id: int,
    member_data: TeamMemberUpdate,
    db: Session = Depends(get_db),
):
    member = get_team_member_or_404(
        db,
        member_id,
    )

    update_data = member_data.model_dump(
        exclude_unset=True
    )

    if "email" in update_data and update_data["email"] is not None:
        normalized_email = str(update_data["email"])

        check_duplicate_email(
            db,
            normalized_email,
            exclude_id=member_id,
        )

        update_data["email"] = normalized_email

    for field, value in update_data.items():
        setattr(member, field, value)

    try:
        db.commit()
        db.refresh(member)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to update team member. The email may already be in use.",
        )

    return member


@router.patch(
    "/{member_id}/status",
    response_model=TeamMemberResponse,
)
def update_team_member_status(
    member_id: int,
    status_data: TeamMemberStatusUpdate,
    db: Session = Depends(get_db),
):
    member = get_team_member_or_404(
        db,
        member_id,
    )

    update_data = status_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one status field must be provided.",
        )

    for field, value in update_data.items():
        setattr(member, field, value)

    db.commit()
    db.refresh(member)

    return member


@router.delete(
    "/{member_id}",
    status_code=status.HTTP_200_OK,
)
def delete_team_member(
    member_id: int,
    db: Session = Depends(get_db),
):
    member = get_team_member_or_404(
        db,
        member_id,
    )

    db.delete(member)
    db.commit()

    return {
        "message": "Team member deleted successfully.",
        "id": member_id,
    }
