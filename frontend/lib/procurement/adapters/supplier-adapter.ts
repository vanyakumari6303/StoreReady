// ─────────────────────────────────────────────────────────────
// Supplier Adapter
// Maps backend API Supplier to EnterpriseSupplier
// ─────────────────────────────────────────────────────────────

import { Supplier } from "@/types/api";
import { EnterpriseSupplier, SupplierAddress, BankDetails } from "../types";
import { ProcurementEngineConfig } from "../engine/config";
import { generateId } from "../engine/helpers";

/**
 * Maps a backend API Supplier (minimal fields) to an EnterpriseSupplier
 * with default values for the additional enterprise fields.
 */
export function mapApiSupplierToEnterprise(
  apiSupplier: Supplier
): EnterpriseSupplier {
  const now = new Date().toISOString();

  const defaultAddress: SupplierAddress = {
    street: "",
    city: "",
    state: "",
    zip: "",
  };

  const defaultBankDetails: BankDetails = {
    bankName: "",
    accountNumber: "",
    ifscCode: "",
  };

  return {
    id: apiSupplier.id || generateId(ProcurementEngineConfig.supplierIdPrefix),
    tenantId: apiSupplier.tenant_id,
    name: apiSupplier.name,
    category: apiSupplier.category || undefined,
    contactName: "",
    contactEmail: apiSupplier.contact_email || "",
    phone: apiSupplier.phone || "",
    address: defaultAddress,
    gstNumber: "",
    panNumber: "",
    paymentTerms: ProcurementEngineConfig.supplier.defaultPaymentTerms,
    creditLimit: ProcurementEngineConfig.supplier.defaultCreditLimit,
    currency: ProcurementEngineConfig.defaultCurrency,
    bankDetails: defaultBankDetails,
    rating: 3,
    isPreferred: apiSupplier.is_verified || false,
    leadTimeDays: ProcurementEngineConfig.supplier.defaultLeadTimeDays,
    status: "active",
    tags: [],
    createdAt: apiSupplier.created_at || now,
    updatedAt: now,
    version: 1,
  };
}

/**
 * Maps an EnterpriseSupplier back to the minimal API Supplier format
 * for backend synchronization.
 */
export function mapEnterpriseToApiSupplier(
  enterprise: EnterpriseSupplier
): Partial<Supplier> {
  return {
    id: enterprise.id,
    tenant_id: enterprise.tenantId,
    name: enterprise.name,
    category: enterprise.category || null,
    contact_email: enterprise.contactEmail || null,
    phone: enterprise.phone || null,
    is_verified: enterprise.isPreferred,
  };
}
