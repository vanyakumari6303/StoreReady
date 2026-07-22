// ─────────────────────────────────────────────────────────────
// POS Payment Strategies Registry
// Implements Strategy Pattern for checkout payments
// ─────────────────────────────────────────────────────────────

import { PaymentRequest } from "../types";
import { createPaymentOrder } from "@/lib/api/payments";

export interface PaymentStrategyResult {
  success: boolean;
  reference?: string;
  errorMessage?: string;
  razorpayOrderId?: string;
  razorpayKey?: string;
}

export interface IPaymentStrategy {
  process(payment: PaymentRequest): Promise<PaymentStrategyResult>;
}

export class CashPaymentStrategy implements IPaymentStrategy {
  public async process(payment: PaymentRequest): Promise<PaymentStrategyResult> {
    return {
      success: true,
      reference: "CASH_TRANSACTION",
    };
  }
}

export class CardPaymentStrategy implements IPaymentStrategy {
  public async process(payment: PaymentRequest): Promise<PaymentStrategyResult> {
    const ref = payment.transactionReference || `CRD_${Date.now()}`;
    return {
      success: true,
      reference: ref,
    };
  }
}

export class UPIPaymentStrategy implements IPaymentStrategy {
  public async process(payment: PaymentRequest): Promise<PaymentStrategyResult> {
    const ref = payment.transactionReference || `UPI_${Date.now()}`;
    return {
      success: true,
      reference: ref,
    };
  }
}

export class WalletPaymentStrategy implements IPaymentStrategy {
  public async process(payment: PaymentRequest): Promise<PaymentStrategyResult> {
    return {
      success: true,
      reference: "WALLET_DEBIT",
    };
  }
}

export class SplitPaymentStrategy implements IPaymentStrategy {
  public async process(payment: PaymentRequest): Promise<PaymentStrategyResult> {
    return {
      success: true,
      reference: `SPLIT_${Date.now()}`,
    };
  }
}

export class RazorpayPaymentStrategy implements IPaymentStrategy {
  private salesOrderId: string;

  constructor(salesOrderId: string) {
    this.salesOrderId = salesOrderId;
  }

  public async process(payment: PaymentRequest): Promise<PaymentStrategyResult> {
    try {
      const orderRes = await createPaymentOrder(this.salesOrderId);
      return {
        success: true,
        reference: orderRes.provider_order_id,
        razorpayOrderId: orderRes.provider_order_id,
        razorpayKey: orderRes.key_id,
      };
    } catch (error) {
      return {
        success: false,
        errorMessage: error instanceof Error ? error.message : "Failed to create Razorpay order",
      };
    }
  }
}

class PaymentStrategyRegistry {
  private strategies = new Map<string, IPaymentStrategy>();

  constructor() {
    this.register("cash", new CashPaymentStrategy());
    this.register("card", new CardPaymentStrategy());
    this.register("upi", new UPIPaymentStrategy());
    this.register("wallet", new WalletPaymentStrategy());
    this.register("split", new SplitPaymentStrategy());
  }

  public register(method: string, strategy: IPaymentStrategy): void {
    this.strategies.set(method, strategy);
  }

  public get(method: string): IPaymentStrategy | null {
    return this.strategies.get(method) || null;
  }

  public getRazorpayStrategy(salesOrderId: string): RazorpayPaymentStrategy {
    return new RazorpayPaymentStrategy(salesOrderId);
  }
}

export const paymentStrategyRegistry = new PaymentStrategyRegistry();
