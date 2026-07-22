// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Unified Authorization Engine
// Combines RBAC + ABAC into a single authorization decision pipeline
// ─────────────────────────────────────────────────────────────

import { Result, successResult, failureResult, ERROR_CODES } from "../../core/result";
import { RequestContext } from "../../core/context";
import { IAdminRepository } from "../types";
import { ICacheProvider } from "../../core/cache/cache-provider";
import { RbacEngine } from "./rbac-engine";
import { AbacEngine, AbacContext } from "./abac-engine";

export interface AuthorizationRequest {
  module: string;
  action: string;
  resource?: {
    storeId?: string;
    regionId?: string;
    value?: number;
    ownerId?: string;
    departmentId?: string;
  };
}

export interface AuthorizationDecision {
  granted: boolean;
  rbacGranted: boolean;
  abacGranted: boolean;
  roleChain: string[];
  effectivePermissions: string[];
  reason?: string;
}

export interface IAuthorizationEngine {
  authorize(context: RequestContext, request: AuthorizationRequest): Promise<Result<AuthorizationDecision>>;
  can(context: RequestContext, request: AuthorizationRequest): Promise<boolean>;
}

export class AuthorizationEngine implements IAuthorizationEngine {
  private repository: IAdminRepository;
  private rbac: RbacEngine;
  private abac: AbacEngine;

  constructor(repository: IAdminRepository, cache: ICacheProvider) {
    this.repository = repository;
    this.rbac = new RbacEngine(cache);
    this.abac = new AbacEngine();
  }

  /**
   * Full authorization pipeline: RequestContext → RBAC → ABAC → Final Decision
   */
  public async authorize(
    context: RequestContext,
    request: AuthorizationRequest
  ): Promise<Result<AuthorizationDecision>> {
    // Step 1: Load roles for tenant
    const roles = await this.repository.getRoles(context.tenantId);

    // Step 2: RBAC — resolve effective permissions from role hierarchy
    const rbacResult = await this.rbac.resolvePermissions(context, roles);
    if (!rbacResult.success || !rbacResult.data) {
      return failureResult(ERROR_CODES.RBAC_UNAUTHORIZED, "RBAC role resolution failed.");
    }

    const rbacGranted = await this.rbac.can(context, roles, request.module, request.action);

    if (!rbacGranted) {
      return failureResult(
        ERROR_CODES.RBAC_UNAUTHORIZED,
        `RBAC denied: ${request.module}:${request.action} not in effective permissions.`
      );
    }

    // Step 3: ABAC — evaluate contextual attribute policies
    const abacContext: AbacContext = {
      requestContext: context,
      resource: request.resource
        ? { module: request.module, ...request.resource }
        : { module: request.module },
      action: request.action,
    };

    const abacResult = await this.abac.evaluate(abacContext);
    const abacGranted = abacResult.success;

    if (!abacGranted) {
      return failureResult(
        ERROR_CODES.ABAC_POLICY_VIOLATION,
        abacResult.message || "ABAC policy denied access."
      );
    }

    // Step 4: Both RBAC and ABAC granted — final decision
    return successResult<AuthorizationDecision>({
      granted: true,
      rbacGranted: true,
      abacGranted: true,
      roleChain: rbacResult.data.roleChain,
      effectivePermissions: rbacResult.data.effectivePermissions,
    });
  }

  /**
   * Simplified boolean check wrapping the full authorization pipeline.
   */
  public async can(context: RequestContext, request: AuthorizationRequest): Promise<boolean> {
    const result = await this.authorize(context, request);
    return result.success && (result.data?.granted === true);
  }
}
