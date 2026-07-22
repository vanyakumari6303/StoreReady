import { api } from "./client";
import { SalesOrder } from "@/types/api";

export interface PaymentCreateOrderResponse {
  provider_order_id: string;
  amount: number;
  currency: string;
  receipt: string;
  key_id: string;
  raw_response: Record<string, any>;
}

export interface PaymentVerifyRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface PaymentVerifyResponse {
  id: string;
  tenant_id: string;
  sales_order_id: string;
  provider: string;
  provider_order_id: string | null;
  provider_payment_id: string | null;
  amount: number;
  currency: string;
  status: string;
  payment_method: string | null;
  metadata_json: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentRefundRequest {
  provider_payment_id: string;
  amount: number;
  reason?: string;
}

export interface PaymentRefundResponse {
  provider_refund_id: string | null;
  status: string | null;
  raw_response: Record<string, any> | null;
}

export interface PaymentStatusResponse {
  payment_id: string;
  status: string;
  provider_payment_id: string | null;
  updated_at: string | null;
}

export async function createPaymentOrder(salesOrderId: string): Promise<PaymentCreateOrderResponse> {
  const res = await api.post<PaymentCreateOrderResponse>(`/payments/create-order`, null, {
    params: { sales_order_id: salesOrderId },
  });
  return res.data;
}

export async function verifyPayment(data: PaymentVerifyRequest): Promise<PaymentVerifyResponse> {
  const res = await api.post<PaymentVerifyResponse>("/payments/verify", data);
  return res.data;
}

export async function refundPayment(data: PaymentRefundRequest): Promise<PaymentRefundResponse> {
  const res = await api.post<PaymentRefundResponse>("/payments/refund", data);
  return res.data;
}

export async function getPaymentStatus(paymentId: string): Promise<PaymentStatusResponse> {
  const res = await api.get<PaymentStatusResponse>(`/payments/${paymentId}/status`);
  return res.data;
}

export async function getPaymentDetails(paymentId: string): Promise<PaymentVerifyResponse> {
  const res = await api.get<PaymentVerifyResponse>(`/payments/${paymentId}`);
  return res.data;
}