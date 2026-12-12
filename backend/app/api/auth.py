"""Authentication, user profile, and organization settings endpoints."""
import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    require_roles,
    verify_password,
)
from app.database.mongo import get_db
from app.schemas.auth import (
    LoginRequest,
    OrganizationSettingsUpdate,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.utils.audit import log_audit_event

router = APIRouter(tags=["Authentication & Settings"])


@router.post("/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    db = get_db()
    email = payload.email.lower().strip()
    if db.users.find_one({"email": email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    org_id = f"org_{uuid.uuid4().hex[:10]}"
    user_id = f"usr_{uuid.uuid4().hex[:10]}"
    now = datetime.now(timezone.utc)

    org_doc = {
        "id": org_id,
        "name": payload.organization_name.strip(),
        "default_currency": "USD",
        "auto_flag_threshold_usd": 25000.0,
        "require_dual_approval_above": 50000.0,
        "created_at": now,
    }
    db.organizations.insert_one(org_doc)

    user_doc = {
        "id": user_id,
        "email": email,
        "full_name": payload.full_name.strip(),
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "organization_id": org_id,
        "organization_name": org_doc["name"],
        "is_active": True,
        "created_at": now,
    }
    db.users.insert_one(user_doc.copy())

    log_audit_event(
        organization_id=org_id,
        user_id=user_id,
        action="USER_REGISTERED",
        entity_type="user",
        entity_id=user_id,
        details={"email": email, "role": payload.role},
    )

    token = create_access_token({"sub": user_id, "org": org_id, "role": payload.role})
    user_resp = UserResponse(
        id=user_id,
        email=email,
        full_name=user_doc["full_name"],
        role=user_doc["role"],
        organization_id=org_id,
        organization_name=org_doc["name"],
        is_active=True,
        created_at=now,
    )
    return TokenResponse(access_token=token, user=user_resp)


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest):
    db = get_db()
    email = payload.email.lower().strip()
    user = db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled",
        )

    token = create_access_token(
        {"sub": user["id"], "org": user["organization_id"], "role": user["role"]}
    )
    log_audit_event(
        organization_id=user["organization_id"],
        user_id=user["id"],
        action="USER_LOGIN",
        entity_type="user",
        entity_id=user["id"],
    )
    user_resp = UserResponse(
        id=user["id"],
        email=user["email"],
        full_name=user["full_name"],
        role=user["role"],
        organization_id=user["organization_id"],
        organization_name=user.get("organization_name"),
        is_active=user.get("is_active", True),
        created_at=user["created_at"],
    )
    return TokenResponse(access_token=token, user=user_resp)


@router.get("/auth/me", response_model=UserResponse)
def get_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    return UserResponse(**current_user)


@router.get("/settings")
def get_org_settings(current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    org = db.organizations.find_one({"id": current_user["organization_id"]}, {"_id": 0})
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


@router.put("/settings")
def update_org_settings(
    payload: OrganizationSettingsUpdate,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager"])),
):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        updates["updated_at"] = datetime.now(timezone.utc)
        db.organizations.update_one(
            {"id": current_user["organization_id"]},
            {"$set": updates},
        )
        log_audit_event(
            organization_id=current_user["organization_id"],
            user_id=current_user["id"],
            action="ORG_SETTINGS_UPDATED",
            entity_type="organization",
            entity_id=current_user["organization_id"],
            details=updates,
        )
    org = db.organizations.find_one({"id": current_user["organization_id"]}, {"_id": 0})
    return org
