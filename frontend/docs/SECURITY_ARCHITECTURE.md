# StoreReady Production Security Architecture (v1.0)

This document specifies the technical design, lifecycle events, and data flow sequences of the authentication, caching, session management, and multi-factor authorization systems.

---

## 🏛️ Security Hierarchy Overview

```
┌──────────────────────────────────────────────────┐
│                Request Boundaries                │
│             (Standard RequestContext)            │
├──────────────────────────────────────────────────┤
│                Authentication Layer              │
│       (JWT Tokens, CSRF Checks, Fingerprints)    │
├──────────────────────────────────────────────────┤
│             Central Caching Provider             │
│        (ICacheProvider → Memory/Distributed)     │
├──────────────────────────────────────────────────┤
│              Pluggable MFA Managers              │
│       (TOTP, Email OTP, SMS, Backup Codes)       │
└──────────────────────────────────────────────────┘
```

---

## 🔐 1. Authentication Flow

Authentication verifies the user identity context.
1. **User Login**: User submits email and password parameters.
2. **Hash Checks**: Verify password against stored PBKDF2/Bcrypt hash values.
3. **Session Creation**: Issue user session ID.
4. **Token Generation**: AccessToken payload version 1 signed using local HMAC-SHA256 signature generator.
5. **CSRF Setup**: Generate anti-forgery token client-side.
6. **Simulated Cookies**: Save AccessToken to secure local cookies storage.

---

## 🔄 2. Refresh Token Rotation (RTR) Flow

Prevents concurrent session leakages and replay attacks.
```
AccessToken Expired → Client requests token rotation (rotates refresh token)
  → Validate Refresh Token state in Storage
  → IF revoked OR rotated already:
    → EVACUATE whole session chain (potential breach!)
    → Reject request
  → IF valid:
    → Revoke old refresh token
    → Issue new refresh token block
    → Sign new AccessToken version 1 payload
    → Return credentials pair
```

---

## ⏱️ 3. Session Lifecycle

Active session tracking checks absolute and idle timeouts:
- **Absolute Timeout**: Session hard expiry (e.g. 8 hours since creation).
- **Idle Timeout**: Session activity inactivity cutoff (e.g. 15 minutes since last activity).
- **Fingerprint Mismatch**: Device/platform mismatch checks automatically revoke session state.

---

## 📱 4. Multi-Factor Authentication (MFA) Lifecycle

Optional pluggable MFA checks executed before finalizing logins:
- **TotpProvider**: Generates time-based OTP drift token.
- **EmailProvider / SmsProvider**: Generates numeric random pin values.
- **RecoveryCodeProvider**: Handles static verification codes if primary device is unavailable.

---

## 💾 5. Caching Lifecycle

Standardized `ICacheProvider` exposes memory management with namespace evictions:
- Keys are namespaced using colon patterns: `rbac:*`, `session:*`.
- Evictions check namespaces directly: `invalidateNamespace("rbac")` clears all cached permission values immediately.
