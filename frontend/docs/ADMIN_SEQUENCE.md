# Administration Module — Sequence Diagrams

## 1. Permission Check Flow

```
User Action → React Page
  → AdminEngine.can(userId, "pos:write")
    → Repository.getUser(tenantId, userId)
    → Repository.getRole(tenantId, user.roleId)
    → PermissionsEngine.evaluate(role.permissions, "pos:write")
    → return { granted: boolean, reason: string }
  → UI renders based on grant/deny
```

## 2. User Creation Flow

```
UserForm.onSave(name, email, roleId)
  → UsersPage.handleCreateUser()
    → generateId("usr") → newUserId
    → Repository.saveUser(tenantId, newUser)
    → AuditEngine.record({
        action: "user:create",
        severity: "INFO",
        userId: currentUser.id,
        details: { newUserId, name, email }
      })
    → Toast("User created")
    → Reload user list
```

## 3. Session Termination Flow

```
SessionTable.onTerminate(sessionId)
  → SessionsPage.handleTerminate()
    → Repository.getSession(tenantId, sessionId)
    → Repository.saveSession(tenantId, { ...session, active: false, logoutAt })
    → AuditEngine.record({
        action: "session:terminate",
        severity: "SECURITY",
        details: { sessionId, userId: session.userId }
      })
    → Toast("Session terminated")
    → Reload sessions
```

## 4. API Key Provisioning Flow

```
ApiKeysPage.handleProvision(name)
  → generateId("apikey") → newKeyId
  → generateKey("sr_live_...") → maskedKey
  → Repository.saveApiKey(tenantId, {
      id, name, key, scopes, active: true
    })
  → AuditEngine.record({
      action: "apikey:provision",
      severity: "SECURITY"
    })
  → Toast("Key provisioned")
```

## 5. Feature Flag Toggle Flow

```
FeatureFlagsPanel.onToggle(key, enabled)
  → FeatureFlagsPage.handleToggle()
    → Repository.getFeatureFlag(tenantId, key)
    → Repository.saveFeatureFlag(tenantId, { ...flag, enabled })
    → AuditEngine.record({
        action: "feature:toggle",
        severity: "WARNING",
        details: { key, enabled }
      })
    → Toast("Feature toggled")
```

## 6. RBAC Benchmark Flow

```
AdminAnalytics.handleBenchmark()
  → BenchmarkEngine.runAdminBenchmark(10000)
    → For each iteration:
      → PermissionsEngine.evaluate(randomRole, randomPermission)
      → Measure latency
    → Aggregate results:
      → iterations, totalDurationMs, averageLatencyMs
      → permissionChecksCount
    → Return BenchmarkReport
  → Display results in grid
```

## 7. Audit Trail Query Flow

```
AuditPage loads
  → Repository.getAuditLogs(tenantId)
  → Apply severity filter (ALL | INFO | WARNING | SECURITY | CRITICAL)
  → AuditLogTable renders filtered records
  → Each record shows: timestamp, user, module, action, severity badge
```

## 8. Password Policy Update Flow

```
PasswordPolicyCard.onUpdate(changes)
  → SecurityPage.handleUpdate()
    → Merge: { ...currentPolicy, ...changes }
    → Repository.savePasswordPolicy(tenantId, updated)
    → AuditEngine.record({
        action: "policy:update",
        severity: "SECURITY"
      })
    → Toast("Policy updated")
```
