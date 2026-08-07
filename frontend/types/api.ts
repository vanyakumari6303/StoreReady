export interface DashboardSummary {
  stores: number;
  products: number;
  suppliers: number;
  active_products: number;
  low_stock_products: number;
}

export interface Product {
  id: string;
  tenant_id: string;
  supplier_id?: string | null;
  name: string;
  description?: string | null;
  price: number;
  stock_quantity: number;
  image_url?: string | null;
  category?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface SalesOrderItem {
  id: string;
  sales_order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
}

export interface SalesOrder {
  id: string;
  tenant_id: string;
  customer_id: string;
  status: string;
  subtotal_amount: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  order_number: string;
  completed_at?: string | null;
  processing_at?: string | null;
  packed_at?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  created_at: string;
  updated_at: string;
  items: SalesOrderItem[];
}

export interface Customer {
  id: string;
  tenant_id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  tenant_id: string;
  recipient: string;
  subject?: string | null;
  message: string;
  channel: string;
  notification_type: string;
  status: string;
  related_entity_type?: string | null;
  related_entity_id?: string | null;
  provider_response?: Record<string, unknown> | null;
  sent_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerDashboardSummary {
  total_orders: number;
  pending_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  total_spend: number;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  google_id?: string | null;
  avatar_url?: string | null;
  auth_provider?: string;
  email_verified?: boolean;
  last_login?: string | null;
  tenant_id: string;
}

export interface InventoryValuation {
  total_products: number;
  total_stock_units: number;
  inventory_value: number;
}

export interface LowStockProduct {
  product_id: string;
  product_name: string;
  stock_quantity: number;
}

export interface TopSellingProduct {
  product_id: string;
  product_name: string;
  units_sold: number;
}

export interface RevenueSummary {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
}

export interface RecentActivity {
  id: string;
  action: string;
  entity_type: string;
  created_at: string;
}

export interface DashboardKPIs {
  total_products: number;
  inventory_value: number;
  total_customers: number;
  total_suppliers: number;
  low_stock_count: number;
  pending_purchase_orders: number;
  pending_sales_orders: number;
  total_revenue: number;
  monthly_revenue: number;
  today_revenue: number;
  open_alert_count: number;
  critical_alert_count: number;
  out_of_stock_count: number;
  orders_today: number;
  processing_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  total_active_shipments: number;
  pending_shipments: number;
  in_transit_shipments: number;
  out_for_delivery_shipments: number;
  returned_shipments: number;
  average_delivery_days: number;
  delivery_success_rate: number;
  on_time_delivery_rate: number;
  notifications_sent: number;
  notifications_failed: number;
  notifications_pending: number;
  active_jobs: number;
  failed_jobs: number;
  completed_jobs_last_24h: number;
}

export interface DashboardOut {
  kpis: DashboardKPIs;
  recent_activity: RecentActivity[];
  top_selling_products: TopSellingProduct[];
  low_stock_products: LowStockProduct[];
}

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  category?: string | null;
  contact_email?: string | null;
  phone?: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface StorefrontInfo {
  tenant_id: string;
  store_name: string;
  store_slug: string;
  logo_url?: string | null;
  description?: string | null;
  whatsapp_number?: string | null;
  currency: string;
  theme_primary_color: string;
  theme_secondary_color: string;
  theme_font: string;
  banner_url?: string | null;
}

export interface StorefrontProductOut {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  compare_at_price?: number | null;
  stock_quantity: number;
  image_url?: string | null;
  category?: string | null;
  brand?: string | null;
  sku?: string | null;
  average_rating: number;
  rating_count: number;
  sales_count: number;
  is_active: boolean;
  created_at: string;
}

export interface StorefrontProductPage {
  items: StorefrontProductOut[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface StorefrontToken {
  access_token: string;
  refresh_token: string;
  token_type: string;
  tenant_id: string;
  customer_id: string;
}

export interface StorefrontAddressOut {
  id: string;
  customer_id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
}

export interface StorefrontReviewOut {
  id: string;
  product_id: string;
  display_name: string;
  rating: number;
  review_text?: string | null;
  verified_purchase: boolean;
  created_at: string;
}

export interface StorefrontCartItemOut {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  image_url?: string | null;
}

export interface StorefrontCartOut {
  id: string;
  items: StorefrontCartItemOut[];
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  grand_total: number;
  total_items: number;
}

