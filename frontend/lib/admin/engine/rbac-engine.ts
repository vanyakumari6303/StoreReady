// ─────────────────────────────────────────────────────────────
// StoreReady Admin — RBAC Engine
// Resolves role hierarchy and effective permissions with caching
// ─────────────────────────────────────────────────────────────

import { Role } from "../types";
import { ICacheProvider } from "../../core/cache/cache-provider";
import { buildCacheKey } from "../../core/cache/cache-keys";
import { Result, successResult, failureResult, ERROR_CODES } from "../../core/result";
import { RequestContext } from "../../core/context";

export interface RbacResolution {
  effectivePermissions: string[];
  roleChain: string[];
}

export interface IRbacEngine {
  resolvePermissions(context: RequestContext, roles: Role[]): Promise<Result<RbacResolution>>;
  can(context: RequestContext, roles: Role[], module: string, action: string): Promise<boolean>;
}

export class RbacEngine implements IRbacEngine {
  private cache: ICacheProvider;

  constructor(cache: ICacheProvider) {
    this.cache = cache;
  }

  /**
   * Traverses the role hierarchy recursively to build effective permissions set.
   * Supports wildcard (*:*, module:*) and deny overrides.
   */
  public async resolvePermissions(context: RequestContext, roles: Role[]): Promise<Result<RbacResolution>> {
    const cacheKey = buildCacheKey("rbac", `${context.tenantId}:${context.userId}:${context.roleId}`);

    // Check cache first
    const cached = await this.cache.get<RbacResolution>(cacheKey);
    if (cached) {
      return successResult(cached);
    }

    const roleMap = new Map<string, Role>(roles.map((r) => [r.id, r]));
    const roleChain: string[] = [];
    const collected = new Set<string>();
    const denied = new Set<string>();

    const traverse = (roleId: string, visited = new Set<string>()): void => {
      if (visited.has(roleId)) return; // Prevent cycles
      visited.add(roleId);

      const role = roleMap.get(roleId);
      if (!role) return;

      roleChain.push(role.name);

      for (const perm of role.permissions) {
        if (perm.startsWith("!")) {
          // Explicit deny: !module:action
          denied.add(perm.substring(1));
        } else {
          collected.add(perm);
        }
      }

      // Traverse parent role if available
      const extendedRole = role as Role & { parentRoleId?: string };
      if (extendedRole.parentRoleId) {
        traverse(extendedRole.parentRoleId, visited);
      }
    };

    traverse(context.roleId);

    // Deny overrides takes precedence: strip denied permissions
    const effectivePermissions = Array.from(collected).filter((p) => !denied.has(p));

    const resolution: RbacResolution = { effectivePermissions, roleChain };

    // Cache for 5 minutes
    await this.cache.set(cacheKey, resolution, 300);

    return successResult(resolution);
  }

  /**
   * Checks if resolved permissions grant module:action access.
   * Supports wildcards: *:*, module:*
   */
  public async can(context: RequestContext, roles: Role[], module: string, action: string): Promise<boolean> {
    const result = await this.resolvePermissions(context, roles);
    if (!result.success || !result.data) return false;

    const { effectivePermissions } = result.data;
    const target = `${module}:${action}`;

    for (const perm of effectivePermissions) {
      if (perm === "*:*") return true;
      if (perm === `${module}:*`) return true;
      if (perm === target) return true;
    }

    return false;
  }
}
