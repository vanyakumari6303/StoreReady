# Configuration Provider Specification

To keep configurations clean of hardcoded settings, environmental variables, or backend locations, StoreReady provides the `ConfigProvider` abstraction. It manages types of configurations, access constraints, and security.

Refer to the implementation in [config/config-provider.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/config/config-provider.ts).

---

## 🛠️ Configuration Value Types

Configuration keys are registered with specific permissions to enforce governance:

1. **`mutable`**: Can be updated or overridden dynamically at runtime.
2. **`readonly`**: Locked configurations (e.g. system constants, encryption version codes). Overwrite attempts throw a `CFG-702` exception.
3. **`encrypted`**: Sensitive values (SMTP passwords, Stripe client keys) encrypted in memory via XOR obfuscation. Listing or printing methods hide the payload and display mask indicators (`••••••••`).

---

## ⚡ Using the Config Provider

### Registering Settings
```typescript
import { defaultConfigRegistry } from "@/lib/core/config/config-registry";

const crmConfig = defaultConfigRegistry.getProvider("crm");

// Register a mutable configuration
crmConfig.set("welcome_points", 100, "mutable");

// Register a read-only configuration
crmConfig.set("system_version", "v1.0.0", "readonly");

// Register an encrypted credential configuration
crmConfig.set("jwt_secret_token", "jwt_key_signature_123_abc", "encrypted");
```

### Retrieving Settings
```typescript
// Automatic transparent decryption
const token = crmConfig.get<string>("jwt_secret_token"); // "jwt_key_signature_123_abc"
```
