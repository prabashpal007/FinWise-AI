"""Verify demo capabilities or the configured Supabase project's asymmetric JWTs."""

import secrets
import hashlib
import os
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from uuid import UUID
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app.core.db import MODE, get_db
from app.models.core import DeletedIdentity, Profile

_demo_key = secrets.token_bytes(32)
bearer = HTTPBearer(auto_error=False)
issuer = os.getenv("SUPABASE_URL", "").rstrip("/") + "/auth/v1"


@lru_cache(maxsize=1)
def jwks():
    if not issuer.startswith("https://"):
        raise RuntimeError("SUPABASE_URL requires HTTPS")
    return jwt.PyJWKClient(issuer + "/.well-known/jwks.json", timeout=5)


def demo_token(user_id: str):
    return jwt.encode(
        {
            "sub": user_id,
            "aud": "finwise-demo",
            "exp": datetime.now(timezone.utc) + timedelta(hours=12),
        },
        _demo_key,
        algorithm="HS256",
    )


def current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> Profile:
    if credentials is None:
        raise HTTPException(401, "Please sign in")
    try:
        token = credentials.credentials
        if MODE == "demo":
            claims = jwt.decode(
                token,
                _demo_key,
                algorithms=["HS256"],
                audience="finwise-demo",
                options={"require": ["exp", "sub"]},
            )
        else:
            claims = jwt.decode(
                token,
                jwks().get_signing_key_from_jwt(token).key,
                algorithms=["ES256", "RS256"],
                audience="authenticated",
                issuer=issuer,
                options={"require": ["exp", "sub", "iss", "aud"]},
            )
        uid = str(UUID(claims["sub"]))
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(
            503, "Sign-in verification temporarily unavailable"
        ) from None
    except (jwt.PyJWTError, ValueError, TypeError, KeyError):
        raise HTTPException(401, "Session invalid or expired") from None
    profile = db.get(Profile, uid)
    if not profile and MODE == "production":
        if db.get(DeletedIdentity, hashlib.sha256(uid.encode()).hexdigest()):
            raise HTTPException(401, "Session ended")
        profile = Profile(id=uid)
        db.add(profile)
        db.flush()
    if not profile:
        raise HTTPException(401, "Session ended")
    return profile
