from sqlalchemy.orm import Session
from app import models, schemas
from app.auth import get_password_hash

def get_user(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def get_user_by_username(db: Session, username: str):
    return db.query(models.User).filter(models.User.username == username).first()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        username=user.username,
        hashed_password=hashed_password
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


def get_project(db: Session, project_id: int):
    return db.query(models.Project).filter(models.Project.id == project_id).first()

def get_user_projects(db: Session, user_id: int):
    # Get unique list of projects where user is owner or listed in project_members
    owned = db.query(models.Project).filter(models.Project.owner_id == user_id).all()
    memberships = db.query(models.Project).join(
        models.ProjectMember
    ).filter(models.ProjectMember.user_id == user_id).all()
    
    unique_projects = {p.id: p for p in owned + memberships}
    return list(unique_projects.values())

def create_project(db: Session, project: schemas.ProjectCreate, owner_id: int):
    db_project = models.Project(
        name=project.name,
        description=project.description,
        owner_id=owner_id
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)

    # Automatically add creator as an Admin member of the project
    db_member = models.ProjectMember(
        project_id=db_project.id,
        user_id=owner_id,
        role="Admin"
    )
    db.add(db_member)
    db.commit()
    
    return db_project


def get_project_member(db: Session, project_id: int, user_id: int):
    return db.query(models.ProjectMember).filter(
        models.ProjectMember.project_id == project_id,
        models.ProjectMember.user_id == user_id
    ).first()

def add_project_member(db: Session, project_id: int, user_id: int, role: str):
    db_member = get_project_member(db, project_id, user_id)
    if db_member:
        db_member.role = role
    else:
        db_member = models.ProjectMember(
            project_id=project_id,
            user_id=user_id,
            role=role
        )
        db.add(db_member)
    db.commit()
    return db_member

def remove_project_member(db: Session, project_id: int, user_id: int):
    db_member = get_project_member(db, project_id, user_id)
    if db_member:
        db.delete(db_member)
        db.commit()
        return True
    return False


def get_project_tasks(db: Session, project_id: int):
    return db.query(models.Task).filter(models.Task.project_id == project_id).all()

def create_project_task(db: Session, task: schemas.TaskCreate, project_id: int):
    db_task = models.Task(
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        due_date=task.due_date,
        assignee_id=task.assignee_id,
        project_id=project_id
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


def get_task(db: Session, task_id: int):
    return db.query(models.Task).filter(models.Task.id == task_id).first()

def update_task(db: Session, db_task: models.Task, task_update: schemas.TaskUpdate):
    update_data = task_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_task, key, value)
    db.commit()
    db.refresh(db_task)
    return db_task

def update_task_status(db: Session, db_task: models.Task, status: str):
    db_task.status = status
    db.commit()
    db.refresh(db_task)
    return db_task

def delete_task(db: Session, task_id: int):
    db_task = get_task(db, task_id)
    if db_task:
        db.delete(db_task)
        db.commit()
        return True
    return False
