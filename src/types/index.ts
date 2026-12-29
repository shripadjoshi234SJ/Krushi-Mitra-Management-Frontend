export type Role = "owner" | "farmer";

export interface Shop {
  name: string;
  address: string;
  city: string;
  state: string;
}

export interface User {
  id: string;
  _id?: string;
  full_name: string;
  email: string;
  mobile: string;
  role: Role;
  shop: Shop | null;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  brand: string;
  description: string;
  image_url: string;
  purchase_price: number;
  selling_price: number;
  avg_cost: number;
  quantity: number;
  min_stock_level: number;
  expiry_date: string | null;
  batch_number: string;
  created_at: string;
  stock_value?: number;
  low_stock?: boolean;
  shop?: Shop | null;
}

export interface StockMovement {
  id: string;
  product_id: string;
  product_name: string;
  type: "initial" | "in" | "out" | "purchase" | "sale";
  quantity: number;
  previous_qty: number;
  new_qty: number;
  unit_cost: number;
  reference: string | null;
  note: string;
  created_at: string;
}

export interface PurchaseItem {
  product_id: string;
  name: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Purchase {
  id: string;
  supplier_id?: string | null;
  supplier_name: string;
  items: PurchaseItem[];
  total_amount: number;
  purchase_date: string;
  invoice_number: string;
  notes: string;
}

export interface SaleItem {
  product_id: string;
  name: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  total: number;
  cost_total: number;
}

export interface Sale {
  id: string;
  invoice_number: string;
  customer_name: string;
  customer_mobile: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  cogs: number;
  gross_profit: number;
  payment_method: string;
  sale_date: string;
}

export interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  expense_date: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact_person: string;
  mobile: string;
  email: string | null;
  address: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  address: string;
}

export interface AuditLog {
  id: string;
  user_name: string;
  user_role: string;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface OwnerDashboard {
  stats: {
    total_products: number;
    stock_value: number;
    potential_revenue: number;
    todays_sales: number;
    todays_orders: number;
    monthly_sales: number;
    monthly_revenue: number;
    monthly_cogs: number;
    monthly_tax: number;
    monthly_expenses: number;
    monthly_gross_profit: number;
    monthly_net_profit: number;
    yearly_revenue: number;
    yearly_net_profit: number;
    low_stock_count: number;
    expiring_count: number;
  };
  series: { month: string; sales: number; expenses: number; profit: number }[];
  categories: { category: string; count: number; value: number }[];
  recent_sales: Sale[];
  recent_purchases: Purchase[];
  recent_activity: AuditLog[];
  low_stock: Product[];
  expiring: (Product & { expired: boolean; days_left: number | null })[];
  reorder_suggestions: {
    id: string;
    name: string;
    category: string;
    quantity: number;
    min_stock_level: number;
    monthly_sales_rate: number;
    suggested_quantity: number;
  }[];
  fast_moving: { id: string; name: string; monthly_rate: number }[];
  shop: Shop | null;
}

export interface FarmerDashboard {
  stats: {
    total_products: number;
    total_shops: number;
    total_categories: number;
    generated_at: string;
  };
  categories: string[];
  recent_products: Product[];
  user: { full_name: string; mobile: string };
}

export interface InventoryOverview {
  stats: {
    total_products: number;
    low_stock_count: number;
    expiring_count: number;
    expired_count: number;
    stock_value: number;
    potential_revenue: number;
  };
  low_stock: Product[];
  expiring: (Product & { expired: boolean; days_left: number | null })[];
}

export interface ProfitReport {
  from: string;
  to: string;
  monthly: {
    month: string;
    revenue: number;
    cogs: number;
    expenses: number;
    gross_profit: number;
    net_profit: number;
  }[];
  summary: {
    revenue: number;
    cogs: number;
    gross_profit: number;
    operating_expenses: number;
    net_profit: number;
    inventory_purchased: number;
    orders: number;
  };
}

export interface SalesReport {
  from: string;
  to: string;
  rows: Sale[];
  summary: { orders: number; revenue: number; cogs: number; tax: number; gross_profit: number; collected: number };
}

export interface PurchasesReport {
  from: string;
  to: string;
  rows: Purchase[];
  summary: { purchases: number; total_amount: number };
}

export interface ExpensesReport {
  from: string;
  to: string;
  rows: Expense[];
  by_category: { category: string; amount: number }[];
  summary: { count: number; total: number };
}

export interface InventoryReport {
  rows: Product[];
  summary: { products: number; stock_value: number; potential_revenue: number; low_stock: number };
}

export interface AssistantReply {
  answer: string;
  source: "ai" | "rules";
  context: Record<string, unknown>;
}
