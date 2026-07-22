# Base Repository Specification

To avoid repeating CRUD loops, metadata updates, and version checks across different modules, all repositories extend `BaseRepository<T>`.

Refer to the implementation in [repository/base-repository.ts](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/core/repository/base-repository.ts).

---

## 🏗️ Repository Contract Abstractions

Repositories extending `BaseRepository<T>` inherit the following standard CRUD API:

| Method | Type | Description |
|---|---|---|
| `findAll(tenantId)` | `Promise<T[]>` | Lists all active (non-deleted) records for a tenant. |
| `findById(tenantId, id)` | `Promise<T \| null>` | Returns a specific record. Returns null if soft-deleted. |
| `save(tenantId, entity)` | `Promise<T>` | Performs an upsert. Increments `version` and stamps `updatedAt`. |
| `delete(tenantId, id)` | `Promise<void>` | Performs a soft-delete (sets `deletedAt`). |
| `hardDelete(tenantId, id)`| `Promise<void>` | Permanently purges a record from the underlying storage. |
| `exists(tenantId, id)` | `Promise<boolean>` | True if the active entity exists. |
| `count(tenantId)` | `Promise<number>` | Returns active records count. |
| `findWhere(tenantId, fn)` | `Promise<T[]>` | Filters active records using a custom predicate. |
| `findPaged(tenantId, p)` | `Promise<PagedResult<T>>`| Returns a sorted, paginated slice. |
| `subscribe(callback)` | `() => void` | Listens to data changes. Returns unsubscribe helper. |

---

## 🛠️ Implementing a Subclass Repository

Declare the entity key mappings by overriding the abstract `storageKey()` method:

```typescript
import { BaseRepository, BaseEntity } from "@/lib/core/repository/base-repository";
import { STORAGE_KEYS } from "@/lib/core/storage/storage-keys";

export interface InventoryItem extends BaseEntity {
  sku: string;
  qty: number;
}

export class LocalInventoryRepository extends BaseRepository<InventoryItem> {
  protected storageKey(): string {
    return STORAGE_KEYS.INV_PRODUCTS;
  }
}
```
