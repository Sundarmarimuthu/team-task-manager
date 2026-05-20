from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import crud, schemas, models
from app.database import get_db
from app.auth import get_current_user

router = APIRouter(prefix="/projects", tags=["Projects"])

@router.get("/", response_model=List[schemas.ProjectOut])
def list_projects(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return crud.get_user_projects(db, user_id=current_user.id)

@router.post("/", response_model=schemas.ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    project_in: schemas.ProjectCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return crud.create_project(db, project=project_in, owner_id=current_user.id)

@router.get("/{project_id}", response_model=schemas.ProjectDetailsOut)
def read_project(
    project_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = crud.get_project(db, project_id=project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Check if user is a member or owner
    membership = crud.get_project_member(db, project_id=project_id, user_id=current_user.id)
    if not membership and project.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this project"
        )
        
    members_out = []
    for member in project.members:
        members_out.append(schemas.ProjectMemberOut(
            user_id=member.user.id,
            username=member.user.username,
            email=member.user.email,
            role=member.role,
            joined_at=member.joined_at
        ))
        
    return schemas.ProjectDetailsOut(
        id=project.id,
        name=project.name,
        description=project.description,
        owner_id=project.owner_id,
        created_at=project.created_at,
        owner=schemas.UserOut(
            id=project.owner.id,
            email=project.owner.email,
            username=project.owner.username,
            created_at=project.owner.created_at
        ),
        members=members_out
    )

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = crud.get_project(db, project_id=project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Only the owner can delete the project
    if project.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner can delete the project"
        )
        
    db.delete(project)
    db.commit()
    return

@router.post("/{project_id}/members", response_model=schemas.ProjectMemberOut)
def add_member(
    project_id: int,
    member_in: schemas.ProjectMemberAdd,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = crud.get_project(db, project_id=project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Enforce RBAC: Only project Admins can add members
    membership = crud.get_project_member(db, project_id=project_id, user_id=current_user.id)
    if not membership or membership.role != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only project Admins can add members"
        )
        
    user_to_add = crud.get_user_by_email(db, email=member_in.email)
    if not user_to_add:
        raise HTTPException(
            status_code=404,
            detail="User with this email not found"
        )
        
    added = crud.add_project_member(
        db, project_id=project_id, user_id=user_to_add.id, role=member_in.role
    )
    
    return schemas.ProjectMemberOut(
        user_id=user_to_add.id,
        username=user_to_add.username,
        email=user_to_add.email,
        role=added.role,
        joined_at=added.joined_at
    )

@router.delete("/{project_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(
    project_id: int,
    user_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = crud.get_project(db, project_id=project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Enforce RBAC: Only project Admins can remove members
    membership = crud.get_project_member(db, project_id=project_id, user_id=current_user.id)
    if not membership or membership.role != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only project Admins can remove members"
        )
        
    # Cannot remove the project owner
    if project.owner_id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot remove the project owner from the project"
        )
        
    success = crud.remove_project_member(db, project_id=project_id, user_id=user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Member not found in project")
        
    return
