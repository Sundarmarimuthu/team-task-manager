from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import crud, schemas, models
from app.database import get_db
from app.auth import get_current_user

router = APIRouter(tags=["Tasks"])

@router.get("/projects/{project_id}/tasks", response_model=List[schemas.TaskOut])
def list_project_tasks(
    project_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Enforce project membership check
    membership = crud.get_project_member(db, project_id=project_id, user_id=current_user.id)
    if not membership:
        project = crud.get_project(db, project_id=project_id)
        if not project or project.owner_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a member of this project"
            )
            
    return crud.get_project_tasks(db, project_id=project_id)

@router.post("/projects/{project_id}/tasks", response_model=schemas.TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    project_id: int,
    task_in: schemas.TaskCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = crud.get_project(db, project_id=project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Enforce RBAC: Only project Admins can create tasks
    membership = crud.get_project_member(db, project_id=project_id, user_id=current_user.id)
    if not membership or membership.role != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only project Admins can create tasks"
        )
        
    # Validate assignee if provided
    if task_in.assignee_id:
        assignee = crud.get_user(db, user_id=task_in.assignee_id)
        if not assignee:
            raise HTTPException(status_code=404, detail="Assignee not found")
        # Ensure assignee is a member of the project
        assignee_member = crud.get_project_member(db, project_id=project_id, user_id=task_in.assignee_id)
        if not assignee_member:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Assignee must be a member of this project"
            )
            
    return crud.create_project_task(db, task=task_in, project_id=project_id)

@router.put("/tasks/{task_id}", response_model=schemas.TaskOut)
def update_task(
    task_id: int,
    task_update: schemas.TaskUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_task = crud.get_task(db, task_id=task_id)
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
        
    # Check if current user is a project member
    membership = crud.get_project_member(db, project_id=db_task.project_id, user_id=current_user.id)
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this project"
        )
        
    # RBAC logic:
    # 1. Project Admin can update anything.
    # 2. Project Member can ONLY update the task status.
    is_admin = membership.role == "Admin"
    
    update_data = task_update.model_dump(exclude_unset=True)
    if not is_admin:
        non_status_keys = [k for k in update_data.keys() if k != "status"]
        if non_status_keys:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Project Members can only update task status. Full edits require Admin role."
            )
            
    # Validate assignee if provided
    if "assignee_id" in update_data and update_data["assignee_id"]:
        assignee = crud.get_user(db, user_id=update_data["assignee_id"])
        if not assignee:
            raise HTTPException(status_code=404, detail="Assignee not found")
        assignee_member = crud.get_project_member(db, project_id=db_task.project_id, user_id=update_data["assignee_id"])
        if not assignee_member:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Assignee must be a member of this project"
            )
            
    return crud.update_task(db, db_task=db_task, task_update=task_update)

@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_task = crud.get_task(db, task_id=task_id)
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
        
    # Enforce RBAC: Only project Admins can delete tasks
    membership = crud.get_project_member(db, project_id=db_task.project_id, user_id=current_user.id)
    if not membership or membership.role != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only project Admins can delete tasks"
        )
        
    crud.delete_task(db, task_id=task_id)
    return
