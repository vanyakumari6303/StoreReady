// ─────────────────────────────────────────────────────────────
// StoreReady Security — Incident Tracker Engine
// Models the full security incident lifecycle state machine
// ─────────────────────────────────────────────────────────────

import { readFromStorage, writeToStorage } from "../storage";
import { generateId } from "../engine/helpers";

const INCIDENTS_KEY = "storeready_admin_security_incidents_v1";

export type IncidentStatus = "open" | "assigned" | "investigating" | "resolved" | "closed";
export type IncidentSeverity = "low" | "medium" | "high" | "critical";

export interface SecurityIncident {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  riskScore: number;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  closedAt?: string;
  tags: string[];
}

export interface ISecurityIncidentEngine {
  openIncident(tenantId: string, userId: string, title: string, riskScore: number, severity: IncidentSeverity): Promise<SecurityIncident>;
  assignIncident(tenantId: string, incidentId: string, assignedTo: string): Promise<SecurityIncident | null>;
  resolveIncident(tenantId: string, incidentId: string): Promise<SecurityIncident | null>;
  closeIncident(tenantId: string, incidentId: string): Promise<SecurityIncident | null>;
  listIncidents(tenantId: string, status?: IncidentStatus): Promise<SecurityIncident[]>;
}

export class SecurityIncidentEngine implements ISecurityIncidentEngine {
  private getIncidents(): SecurityIncident[] {
    return readFromStorage<SecurityIncident[]>(INCIDENTS_KEY, []);
  }

  private save(incidents: SecurityIncident[]): void {
    writeToStorage(INCIDENTS_KEY, incidents);
  }

  public async openIncident(
    tenantId: string,
    userId: string,
    title: string,
    riskScore: number,
    severity: IncidentSeverity
  ): Promise<SecurityIncident> {
    const incident: SecurityIncident = {
      id: generateId("inc"),
      tenantId,
      userId,
      title,
      description: `Automated incident detected for user ${userId}. Risk score: ${riskScore}/100.`,
      severity,
      status: "open",
      riskScore,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      tags: ["automated", severity],
    };

    const incidents = this.getIncidents();
    incidents.push(incident);
    this.save(incidents);

    return incident;
  }

  public async assignIncident(tenantId: string, incidentId: string, assignedTo: string): Promise<SecurityIncident | null> {
    const incidents = this.getIncidents();
    const idx = incidents.findIndex((i) => i.id === incidentId && i.tenantId === tenantId);
    if (idx === -1) return null;

    incidents[idx] = {
      ...incidents[idx],
      status: "assigned",
      assignedTo,
      updatedAt: new Date().toISOString(),
    };
    this.save(incidents);
    return incidents[idx];
  }

  public async resolveIncident(tenantId: string, incidentId: string): Promise<SecurityIncident | null> {
    const incidents = this.getIncidents();
    const idx = incidents.findIndex((i) => i.id === incidentId && i.tenantId === tenantId);
    if (idx === -1) return null;

    incidents[idx] = {
      ...incidents[idx],
      status: "resolved",
      resolvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.save(incidents);
    return incidents[idx];
  }

  public async closeIncident(tenantId: string, incidentId: string): Promise<SecurityIncident | null> {
    const incidents = this.getIncidents();
    const idx = incidents.findIndex((i) => i.id === incidentId && i.tenantId === tenantId);
    if (idx === -1) return null;

    incidents[idx] = {
      ...incidents[idx],
      status: "closed",
      closedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.save(incidents);
    return incidents[idx];
  }

  public async listIncidents(tenantId: string, status?: IncidentStatus): Promise<SecurityIncident[]> {
    const incidents = this.getIncidents().filter((i) => i.tenantId === tenantId);
    if (status) return incidents.filter((i) => i.status === status);
    return incidents;
  }
}

export const defaultIncidentEngine = new SecurityIncidentEngine();
