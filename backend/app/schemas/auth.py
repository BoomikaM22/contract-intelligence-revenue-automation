"""Pydantic schemas for authentication, users, and organizations."""
from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=120)
    organization_name: str = Field(default="Acme Enterprise Corp", min_length=2, max_length=120)
    role: Literal["admin", "finance_manager", "analyst", "viewer"] = "admin"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: str
    organization_id: str
    organization_name: Optional[str] = None
    is_active: bool = True
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class OrganizationSettingsUpdate(BaseModel):
    name: Optional[str] = None
    auto_flag_threshold_usd: Optional[float] = Field(default=None, ge=0)
    default_currency: Optional[str] = Field(default=None, max_length=8)
    require_dual_approval_above: Optional[float] = Field(default=None, ge=0)
