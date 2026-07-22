// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Enterprise Approval Workflow Engine
// Configurable approval chains: sequential, parallel, delegation
// ─────────────────────────────────────────────────────────────

import { readFromStorage, writeToStorage } from "../storage";
import { generateId } from "../engine/helpers";

const WORKFLOWS_KEY = "storeready_admin_workflows_v1";

export type ApprovalStatus = "pending" | "approved" | "rejected" | "delegated" | "escalated" | "timed_out";
export type ApprovalMode = "sequential" | "parallel";

export interface ApprovalStep {
  id: string;
  stepIndex: number;
  roleId: string;           // Which role must approve this step
  approverId?: string;      // Specific user (optional — overrides role)
  status: ApprovalStatus;
  decidedAt?: string;
  delegatedTo?: string;
  comment?: string;
}

export interface ApprovalWorkflow {
  id: string;
  type: string;             // e.g. "DISCOUNT_APPROVAL", "JOURNAL_APPROVAL"
  tenantId: string;
  requesterId: string;
  resourceId: string;
  resourceDescription: string;
  mode: ApprovalMode;
  steps: ApprovalStep[];
  status: ApprovalStatus;
  timeoutAt?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface WorkflowDefinition {
  type: string;
  mode: ApprovalMode;
  stepRoles: string[];   // Ordered list of roleIds required to approve
  timeoutMinutes?: number;
}

export interface IApprovalWorkflowEngine {
  defineWorkflow(definition: WorkflowDefinition): void;
  startWorkflow(tenantId: string, requesterId: string, type: string, resourceId: string, description: string): Promise<ApprovalWorkflow | null>;
  decide(tenantId: string, workflowId: string, stepId: string, approverId: string, decision: "approved" | "rejected", comment?: string): Promise<ApprovalWorkflow | null>;
  delegate(tenantId: string, workflowId: string, stepId: string, delegatedTo: string): Promise<ApprovalWorkflow | null>;
  getWorkflow(tenantId: string, workflowId: string): Promise<ApprovalWorkflow | null>;
  listWorkflows(tenantId: string, status?: ApprovalStatus): Promise<ApprovalWorkflow[]>;
}

export class ApprovalWorkflowEngine implements IApprovalWorkflowEngine {
  private definitions = new Map<string, WorkflowDefinition>();

  private getWorkflows(): ApprovalWorkflow[] {
    return readFromStorage<ApprovalWorkflow[]>(WORKFLOWS_KEY, []);
  }

  private save(workflows: ApprovalWorkflow[]): void {
    writeToStorage(WORKFLOWS_KEY, workflows);
  }

  public defineWorkflow(definition: WorkflowDefinition): void {
    this.definitions.set(definition.type, definition);
  }

  public async startWorkflow(
    tenantId: string,
    requesterId: string,
    type: string,
    resourceId: string,
    description: string
  ): Promise<ApprovalWorkflow | null> {
    const definition = this.definitions.get(type);
    if (!definition) return null;

    const timeoutAt = definition.timeoutMinutes
      ? new Date(Date.now() + definition.timeoutMinutes * 60 * 1000).toISOString()
      : undefined;

    const steps: ApprovalStep[] = definition.stepRoles.map((roleId, i) => ({
      id: generateId("step"),
      stepIndex: i,
      roleId,
      status: "pending",
    }));

    const workflow: ApprovalWorkflow = {
      id: generateId("wf"),
      type,
      tenantId,
      requesterId,
      resourceId,
      resourceDescription: description,
      mode: definition.mode,
      steps,
      status: "pending",
      timeoutAt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const workflows = this.getWorkflows();
    workflows.push(workflow);
    this.save(workflows);

    return workflow;
  }

  public async decide(
    tenantId: string,
    workflowId: string,
    stepId: string,
    approverId: string,
    decision: "approved" | "rejected",
    comment?: string
  ): Promise<ApprovalWorkflow | null> {
    const workflows = this.getWorkflows();
    const idx = workflows.findIndex((w) => w.id === workflowId && w.tenantId === tenantId);
    if (idx === -1) return null;

    const wf = { ...workflows[idx] };
    const stepIdx = wf.steps.findIndex((s) => s.id === stepId);
    if (stepIdx === -1) return null;

    wf.steps[stepIdx] = {
      ...wf.steps[stepIdx],
      status: decision,
      approverId,
      decidedAt: new Date().toISOString(),
      comment,
    };

    // Determine overall workflow status
    if (decision === "rejected") {
      wf.status = "rejected";
      wf.completedAt = new Date().toISOString();
    } else if (wf.mode === "sequential") {
      const allApproved = wf.steps.every((s) => s.status === "approved");
      if (allApproved) {
        wf.status = "approved";
        wf.completedAt = new Date().toISOString();
      }
    } else if (wf.mode === "parallel") {
      const allDone = wf.steps.every((s) => s.status !== "pending");
      const anyRejected = wf.steps.some((s) => s.status === "rejected");
      if (allDone) {
        wf.status = anyRejected ? "rejected" : "approved";
        wf.completedAt = new Date().toISOString();
      }
    }

    wf.updatedAt = new Date().toISOString();
    workflows[idx] = wf;
    this.save(workflows);
    return wf;
  }

  public async delegate(
    tenantId: string,
    workflowId: string,
    stepId: string,
    delegatedTo: string
  ): Promise<ApprovalWorkflow | null> {
    const workflows = this.getWorkflows();
    const idx = workflows.findIndex((w) => w.id === workflowId && w.tenantId === tenantId);
    if (idx === -1) return null;

    const wf = { ...workflows[idx] };
    const stepIdx = wf.steps.findIndex((s) => s.id === stepId);
    if (stepIdx === -1) return null;

    wf.steps[stepIdx] = {
      ...wf.steps[stepIdx],
      status: "delegated",
      delegatedTo,
    };

    wf.updatedAt = new Date().toISOString();
    workflows[idx] = wf;
    this.save(workflows);
    return wf;
  }

  public async getWorkflow(tenantId: string, workflowId: string): Promise<ApprovalWorkflow | null> {
    return this.getWorkflows().find((w) => w.id === workflowId && w.tenantId === tenantId) || null;
  }

  public async listWorkflows(tenantId: string, status?: ApprovalStatus): Promise<ApprovalWorkflow[]> {
    const workflows = this.getWorkflows().filter((w) => w.tenantId === tenantId);
    if (status) return workflows.filter((w) => w.status === status);
    return workflows;
  }
}

export const defaultWorkflowEngine = new ApprovalWorkflowEngine();

// Register default enterprise workflow definitions
defaultWorkflowEngine.defineWorkflow({
  type: "DISCOUNT_APPROVAL",
  mode: "sequential",
  stepRoles: ["role_store_manager", "role_regional_manager"],
  timeoutMinutes: 1440,   // 24 hours
});

defaultWorkflowEngine.defineWorkflow({
  type: "JOURNAL_APPROVAL",
  mode: "sequential",
  stepRoles: ["role_finance_manager", "role_cfo"],
  timeoutMinutes: 720,    // 12 hours
});

defaultWorkflowEngine.defineWorkflow({
  type: "EXPENSE_APPROVAL",
  mode: "parallel",
  stepRoles: ["role_finance_manager", "role_department_head"],
  timeoutMinutes: 480,    // 8 hours
});
