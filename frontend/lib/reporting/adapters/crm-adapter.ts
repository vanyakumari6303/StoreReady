// ─────────────────────────────────────────────────────────────
// Reporting → CRM Adapter
// Retrieves customer lifetime values and loyalty metrics
// ─────────────────────────────────────────────────────────────

import { CustomerCLV } from "@/lib/crm/types";

export interface CrmReportMetrics {
  averageHealthScore: number;
  totalLtv: number;
}

export class CrmReportAdapter {
  /**
   * Aggregates Customer CLV list.
   */
  public summarizeCrm(clvs: CustomerCLV[]): CrmReportMetrics {
    const totalLtv = clvs.reduce((sum, c) => sum + c.totalRevenue, 0);
    const totalScore = clvs.reduce((sum, c) => sum + c.healthScore, 0);

    return {
      averageHealthScore: clvs.length > 0 ? totalScore / clvs.length : 70,
      totalLtv,
    };
  }
}
export const crmReportAdapter = new CrmReportAdapter();
