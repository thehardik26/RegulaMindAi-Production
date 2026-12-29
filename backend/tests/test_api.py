from io import BytesIO

from app.core.security import create_access_token, decode_access_token, hash_password, verify_password


def test_health_and_security_headers(client):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert resp.headers["X-Frame-Options"] == "DENY"


def test_password_and_jwt_helpers():
    hashed = hash_password("MySecurePass1!")
    assert hashed != "MySecurePass1!"
    assert verify_password("MySecurePass1!", hashed) is True
    assert verify_password("WrongPass!", hashed) is False
    assert verify_password("x", "not-a-valid-hash") is False

    token = create_access_token(subject="user@example.com", roles=["viewer"])
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "user@example.com"
    assert payload["roles"] == ["viewer"]
    assert decode_access_token("invalid.token.value") is None


def test_register_forces_viewer_role_and_lowercases_email(client):
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "Alice@Example.com",
            "full_name": "Alice Doe",
            "password": "StrongPassword123!",
            "role": "analyst",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["roles"] == ["viewer"]

    dup = client.post(
        "/api/v1/auth/register",
        json={
            "email": "alice@example.com",
            "full_name": "Alice Clone",
            "password": "StrongPassword123!",
        },
    )
    assert dup.status_code == 409


def test_register_rejects_short_password(client):
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "short@example.com",
            "full_name": "Short Pass",
            "password": "123",
        },
    )
    assert resp.status_code == 422


def test_login_and_me(client, viewer_headers):
    me = client.get("/api/v1/auth/me", headers=viewer_headers)
    assert me.status_code == 200
    assert me.json()["email"] == "viewer@example.com"
    assert me.json()["roles"] == ["viewer"]

    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "viewer@example.com", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401


def test_protected_endpoints_require_auth(client):
    assert client.get("/api/v1/documents/").status_code == 401
    assert client.post("/api/v1/chat/ask", json={"question": "test"}).status_code == 401
    assert client.get("/api/v1/dashboard/summary").status_code == 401
    assert client.get("/api/v1/actions/").status_code == 401
    assert client.get("/api/v1/audit-logs/").status_code == 401
    assert client.post(
        "/api/v1/comparisons/compare",
        json={"previous_version_id": 1, "updated_version_id": 2},
    ).status_code == 401
    assert client.post(
        "/api/v1/gap-analysis/assess",
        json={
            "title": "Test",
            "regulatory_version_id": 1,
            "internal_policy_version_id": 2,
        },
    ).status_code == 401


def test_audit_logs_rbac(client, viewer_headers, analyst_headers):
    assert client.get("/api/v1/audit-logs/", headers=viewer_headers).status_code == 403
    assert client.get("/api/v1/audit-logs/", headers=analyst_headers).status_code == 200


def test_dashboard_and_documents_authenticated(client, viewer_headers):
    docs = client.get("/api/v1/documents/", headers=viewer_headers)
    assert docs.status_code == 200
    assert docs.json() == []

    summary = client.get("/api/v1/dashboard/summary", headers=viewer_headers)
    assert summary.status_code == 200
    assert summary.json()["metrics"]["total_documents"] == 0


def test_upload_rejects_spoofed_and_invalid_files(client, analyst_headers):
    bad_ext = client.post(
        "/api/v1/documents/upload",
        headers=analyst_headers,
        data={"title": "Malicious"},
        files={"file": ("script.exe", BytesIO(b"MZhello"), "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    spoofed_pdf = client.post(
        "/api/v1/documents/upload",
        headers=analyst_headers,
        data={"title": "Fake PDF"},
        files={"file": ("../../evil.pdf", BytesIO(b"not a real pdf"), "application/pdf")},
    )
    assert spoofed_pdf.status_code == 400
    assert "signature" in spoofed_pdf.json()["detail"].lower() or "match" in spoofed_pdf.json()["detail"].lower()


def test_viewer_is_read_only(client, viewer_headers, analyst_headers):
    # Read endpoints remain accessible to viewer
    assert client.get("/api/v1/documents/", headers=viewer_headers).status_code == 200
    assert client.get("/api/v1/dashboard/summary", headers=viewer_headers).status_code == 200
    assert client.get("/api/v1/actions/", headers=viewer_headers).status_code == 200

    # All write / analysis / audit endpoints return 403 for viewer
    assert (
        client.post(
            "/api/v1/documents/upload",
            headers=viewer_headers,
            data={"title": "Blocked"},
            files={"file": ("doc.pdf", BytesIO(b"%PDF-1.4 test"), "application/pdf")},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/comparisons/compare",
            headers=viewer_headers,
            json={"previous_version_id": 1, "updated_version_id": 2},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/gap-analysis/assess",
            headers=viewer_headers,
            json={"title": "Blocked", "regulatory_version_id": 1, "internal_policy_version_id": 2},
        ).status_code
        == 403
    )
    assert (
        client.patch(
            "/api/v1/gap-analysis/gaps/1/status",
            headers=viewer_headers,
            json={"analyst_status": "confirmed"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/actions/",
            headers=viewer_headers,
            json={"gap_id": 1, "title": "Blocked action"},
        ).status_code
        == 403
    )
    assert (
        client.patch(
            "/api/v1/actions/1/status",
            headers=viewer_headers,
            json={"status": "resolved"},
        ).status_code
        == 403
    )
    assert client.get("/api/v1/audit-logs/", headers=viewer_headers).status_code == 403

    # Analyst passes RBAC check (404 because gap #1 does not exist, not 403)
    assert (
        client.post(
            "/api/v1/actions/",
            headers=analyst_headers,
            json={"gap_id": 1, "title": "Allowed action"},
        ).status_code
        == 404
    )


def test_chat_validates_bounds(client, viewer_headers):
    resp = client.post(
        "/api/v1/chat/ask",
        headers=viewer_headers,
        json={"question": "", "top_k": 5},
    )
    assert resp.status_code == 422

    too_many = client.post(
        "/api/v1/chat/ask",
        headers=viewer_headers,
        json={"question": "KYC rules", "top_k": 100},
    )
    assert too_many.status_code == 422
