// ─────────────────────────────────────────────────────────────
// StoreReady Admin — ABAC Policy Engine
// Evaluates attribute-based contextual rules beyond RBAC
// ─────────────────────────────────────────────────────────────

import { Result, successResult, failureResult, ERROR_CODES } from "../../core/result";
import { RequestContext } from "../../core/context";

export interface AbacContext {
  requestContext: RequestContext;
  resource?: {
    module: string;
    value?: number;
    storeId?: string;
    regionId?: string;
    departmentId?: string;
    ownerId?: string;
  };
  action: string;
}

export interface AbacPolicyResult {
  granted: boolean;
  policyName?: string;
  reason?: string;
}

export interface IAbacPolicy {
  name: string;
  evaluate(ctx: AbacContext): AbacPolicyResult;
}

// ───── Built-in Enterprise Policies ─────

/** Finance approval cap: Finance Managers may only approve journals below ₹100,000 */
class FinanceApprovalCapPolicy implements IAbacPolicy {
  public name = "finance_approval_cap";

  public evaluate(ctx: AbacContext): AbacPolicyResult {
    if (ctx.resource?.module !== "finance" || ctx.action !== "approve") {
      return { granted: true };
    }
    const amount = ctx.resource?.value ?? 0;
    if (amount > 100000) {
      return {
        granted: false,
        policyName: this.name,
        reason: `Finance approval blocked: amount ₹${amount.toLocaleString("en-IN")} exceeds ₹1,00,000 limit.`,
      };
    }
    return { granted: true };
  }
}

/** Store scope: Users may only operate within their assigned stores */
class StoreScopePolicy implements IAbacPolicy {
  public name = "store_scope_isolation";

  public evaluate(ctx: AbacContext): AbacPolicyResult {
    if (!ctx.resource?.storeId) return { granted: true };

    const userStoreId = ctx.requestContext.storeId;
    if (userStoreId !== ctx.resource.storeId && userStoreId !== "*") {
      return {
        granted: false,
        policyName: this.name,
        reason: `Store scope violation: User is not assigned to store ${ctx.resource.storeId}.`,
      };
    }
    return { granted: true };
  }
}

/** Finance isolation: HR users (roleId matches hr_*) cannot access Finance module */
class HrFinanceIsolationPolicy implements IAbacPolicy {
  public name = "hr_finance_isolation";

  public evaluate(ctx: AbacContext): AbacPolicyResult {
    if (
      ctx.requestContext.roleId.startsWith("role_hr") &&
      ctx.resource?.module === "finance"
    ) {
      return {
        granted: false,
        policyName: this.name,
        reason: "HR users are restricted from accessing the Finance module.",
      };
    }
    return { granted: true };
  }
}

/** Cash refunds above ₹5,000 require manager approval */
class CashRefundCapPolicy implements IAbacPolicy {
  public name = "cash_refund_cap";

  public evaluate(ctx: AbacContext): AbacPolicyResult {
    if (ctx.resource?.module !== "pos" || ctx.action !== "refund") {
      return { granted: true };
    }
    const amount = ctx.resource?.value ?? 0;
    if (amount > 5000) {
      return {
        granted: false,
        policyName: this.name,
        reason: `Cash refund of ₹${amount.toLocaleString("en-IN")} exceeds ₹5,000 limit. Manager approval required.`,
      };
    }
    return { granted: true };
  }
}

// ───── ABAC Engine ─────

export interface IAbacEngine {
  registerPolicy(policy: IAbacPolicy): void;
  evaluate(ctx: AbacContext): Promise<Result<AbacPolicyResult>>;
}

export class AbacEngine implements IAbacEngine {
  private policies: IAbacPolicy[] = [];

  constructor() {
    // Register all default enterprise policies
    this.registerPolicy(new FinanceApprovalCapPolicy());
    this.registerPolicy(new StoreScopePolicy());
    this.registerPolicy(new HrFinanceIsolationPolicy());
    this.registerPolicy(new CashRefundCapPolicy());
  }

  public registerPolicy(policy: IAbacPolicy): void {
    this.policies.push(policy);
  }

  public async evaluate(ctx: AbacContext): Promise<Result<AbacPolicyResult>> {
    for (const policy of this.policies) {
      const result = policy.evaluate(ctx);
      if (!result.granted) {
        return failureResult(ERROR_CODES.ABAC_POLICY_VIOLATION, result.reason || `ABAC policy "${policy.name}" denied access.`);
      }
    }
    return successResult({ granted: true });
  }
}
