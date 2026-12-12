"""Secure file storage service supporting local disk and AWS S3."""
import hashlib
import os
import re
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"}
ALLOWED_MIME_PREFIXES = (
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "image/png",
    "image/jpeg",
    "application/octet-stream",
)


def sanitize_filename(filename: str) -> str:
    base = os.path.basename(filename or "document.txt")
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned[:160] or "document.txt"


def validate_upload(file: UploadFile, content: bytes) -> Tuple[str, str, str]:
    settings = get_settings()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty",
        )
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB",
        )

    safe_name = sanitize_filename(file.filename or "upload.txt")
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    content_type = (file.content_type or "application/octet-stream").lower()
    if not any(content_type.startswith(p) for p in ALLOWED_MIME_PREFIXES):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported MIME type '{content_type}'",
        )

    sha256 = hashlib.sha256(content).hexdigest()
    return safe_name, ext.lstrip("."), sha256


def save_file_bytes(organization_id: str, safe_name: str, content: bytes) -> Tuple[str, str]:
    """Persist bytes to configured storage backend (local or S3) and return (backend, location)."""
    settings = get_settings()
    key = f"{organization_id}/{uuid.uuid4().hex[:10]}_{safe_name}"

    if settings.STORAGE_BACKEND.lower() == "s3" and settings.AWS_S3_BUCKET:
        import boto3

        s3 = boto3.client(
            "s3",
            region_name=settings.AWS_REGION,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID or None,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY or None,
        )
        s3.put_object(Bucket=settings.AWS_S3_BUCKET, Key=key, Body=content)
        return "s3", f"s3://{settings.AWS_S3_BUCKET}/{key}"

    upload_root = Path(settings.UPLOAD_DIR)
    target = upload_root / key
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content)
    return "local", str(target)
