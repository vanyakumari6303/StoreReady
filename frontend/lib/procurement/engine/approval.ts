// ─────────────────────────────────────────────────────────────
// Procurement Approval Engine
// Configuration-driven approval chain routing
// ─────────────────────────────────────────────────────────────

import { PurchaseOrder, ApprovalEntry } from "../types";
import { ProcurementEngineConfig } from "./config";
import { generateId } from "./helpers";

/**
 * Determines the required approval chain based on PO total amount.
 * Uses configurable thresholds from engine/config.ts.
 */
export function getRequiredApprovalChain(totalAmount: number): string[] {
  const thresholds = ProcurementEngineConfig.approvalThresholds;

  for (const threshold of thresholds) {
    if (totalAmount <= threshold.maxAmount) {
      return [...threshold.requiredRoles];
    }
  }

  // Fallback to highest-level approval chain
  const lastThreshold = thresholds[thresholds.length - 1];
  return [...lastThreshold.requiredRoles];
}

/**
 * Determines the next required approver role in the chain.
 * Returns null if all approvals are complete.
 */
export function getNextApproverRole(po: PurchaseOrder): string | null {
  const requiredChain = getRequiredApprovalChain(po.totalAmount);
  const approvedRoles = new Set(
    po.approvalHistory
      .filter((entry) => entry.status === "approved")
      .map((entry) => entry.role)
  );

  for (const role of requiredChain) {
    if (!approvedRoles.has(role)) {
      return role;
    }
  }

  return null; // All approvals complete
}

/**
 * Checks whether the PO has received all required approvals.
 */
export function isFullyApproved(po: PurchaseOrder): boolean {
  return getNextApproverRole(po) === null;
}

/**
 * Creates an approval entry for the given role.
 */
export function createApprovalEntry(
  role: string,
  approverName: string,
  status: "approved" | "rejected",
  comment?: string
): ApprovalEntry {
  return {
    id: generateId("appr"),
    role,
    approverName,
    status,
    comment,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Validates whether the given role is the next required approver.
 */
export function canApprove(po: PurchaseOrder, role: string): { allowed: boolean; reason?: string } {
  if (po.status !== "pending_approval") {
    return { allowed: false, reason: `PO is in "${po.status}" state, not pending approval.` };
  }

  const nextRole = getNextApproverRole(po);
  if (!nextRole) {
    return { allowed: false, reason: "All required approvals have already been granted." };
  }

  if (nextRole !== role) {
    return { allowed: false, reason: `Awaiting approval from "${nextRole}", not "${role}".` };
  }

  // Check for duplicate approvals from the same role
  const alreadyApproved = po.approvalHistory.some(
    (entry) => entry.role === role && entry.status === "approved"
  );
  if (alreadyApproved) {
    return { allowed: false, reason: `Role "${role}" has already approved this PO.` };
  }

  return { allowed: true };
}

/**
 * Returns a human-readable summary of the approval status.
 */
export function getApprovalSummary(po: PurchaseOrder): {
  requiredRoles: string[];
  approvedRoles: string[];
  pendingRoles: string[];
  isComplete: boolean;
  progress: number; // 0-100
} {
  const requiredRoles = getRequiredApprovalChain(po.totalAmount);
  const approvedRoles = po.approvalHistory
    .filter((e) => e.status === "approved")
    .map((e) => e.role);
  const approvedSet = new Set(approvedRoles);
  const pendingRoles = requiredRoles.filter((r) => !approvedSet.has(r));
  const isComplete = pendingRoles.length === 0;
  const progress = requiredRoles.length > 0
    ? Math.round((approvedRoles.length / requiredRoles.length) * 100)
    : 100;

  return { requiredRoles, approvedRoles, pendingRoles, isComplete, progress };
}
