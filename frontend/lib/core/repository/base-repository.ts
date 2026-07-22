// ─────────────────────────────────────────────────────────────
// StoreReady Core — Base Repository
// Generic CRUD with tenant isolation, timestamps, versioning
// ─────────────────────────────────────────────────────────────

import { IStorageProvider, defaultStorageProvider } from "../storage/storage-provider";
import { PagedResult, PaginationParams, paginate } from "../pagination/pagination";

export interface BaseEntity {
  id: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  version: number;       // Optimistic concurrency counter
  deletedAt?: string;    // Soft-delete marker (null = active)
}

type PartialWithRequired<T, K extends keyof T> = Partial<T> & Pick<T, K>;

/**
 * BaseRepository<T> provides standard CRUD operations, tenant isolation,
 * automatic timestamps, optimistic versioning, and subscriber pattern.
 *
 * Usage:
 *   class CustomerRepository extends BaseRepository<Customer> {
 *     protected storageKey() { return STORAGE_KEYS.CUSTOMERS; }
 *   }
 */
export abstract class BaseRepository<T extends BaseEntity> {
  protected storage: IStorageProvider;
  private listeners: (() => void)[] = [];

  constructor(storage: IStorageProvider = defaultStorageProvider) {
    this.storage = storage;
  }

  /** Override to provide the unique storage key for this repository. */
  protected abstract storageKey(): string;

  // ───── Private Helpers ─────

  protected readAll(): T[] {
    return this.storage.get<T[]>(this.storageKey()) ?? [];
  }

  protected writeAll(items: T[]): void {
    this.storage.set(this.storageKey(), items);
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try { listener(); } catch { /* swallow */ }
    }
  }

  // ───── Public CRUD ─────

  /** Returns all non-deleted entities for the given tenant. */
  async findAll(tenantId: string): Promise<T[]> {
    return this.readAll().filter(
      (e) => e.tenantId === tenantId && !e.deletedAt
    );
  }

  /** Returns a single entity by id (tenant-scoped). */
  async findById(tenantId: string, id: string): Promise<T | null> {
    const all = this.readAll();
    return all.find((e) => e.tenantId === tenantId && e.id === id && !e.deletedAt) ?? null;
  }

  /**
   * Upserts an entity (insert or replace by id).
   * Automatically sets updatedAt and increments version.
   */
  async save(tenantId: string, entity: T): Promise<T> {
    const all = this.readAll();
    const now = new Date().toISOString();
    const idx = all.findIndex((e) => e.id === entity.id && e.tenantId === tenantId);

    const updated: T = {
      ...entity,
      tenantId,
      updatedAt: now,
      version: (entity.version ?? 0) + 1,
      createdAt: idx === -1 ? now : (all[idx].createdAt ?? now),
    };

    if (idx === -1) {
      all.push(updated);
    } else {
      all[idx] = updated;
    }

    this.writeAll(all);
    return updated;
  }

  /** Soft-deletes an entity by setting deletedAt. */
  async delete(tenantId: string, id: string): Promise<void> {
    const all = this.readAll();
    const idx = all.findIndex((e) => e.id === id && e.tenantId === tenantId);
    if (idx !== -1) {
      all[idx] = { ...all[idx], deletedAt: new Date().toISOString() };
      this.writeAll(all);
    }
  }

  /** Hard-deletes an entity (permanently removes from storage). */
  async hardDelete(tenantId: string, id: string): Promise<void> {
    const all = this.readAll().filter(
      (e) => !(e.id === id && e.tenantId === tenantId)
    );
    this.writeAll(all);
  }

  /** Returns true if an entity with the given id exists (non-deleted). */
  async exists(tenantId: string, id: string): Promise<boolean> {
    return (await this.findById(tenantId, id)) !== null;
  }

  /** Returns the count of non-deleted entities for the given tenant. */
  async count(tenantId: string): Promise<number> {
    return (await this.findAll(tenantId)).length;
  }

  /** Returns all entities matching the predicate (tenant-scoped, non-deleted). */
  async findWhere(tenantId: string, predicate: (entity: T) => boolean): Promise<T[]> {
    const all = await this.findAll(tenantId);
    return all.filter(predicate);
  }

  /** Returns a paginated slice of entities (tenant-scoped, non-deleted). */
  async findPaged(tenantId: string, params?: Partial<PaginationParams>): Promise<PagedResult<T>> {
    const all = await this.findAll(tenantId);
    return paginate(all, params);
  }

  // ───── Subscription ─────

  /** Subscribes to storage change events. Returns an unsubscribe function. */
  subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }
}
