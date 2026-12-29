import { api } from "./api";
import type {
  AuditLog,
  Customer,
  Expense,
  InventoryOverview,
  Product,
  Purchase,
  Sale,
  StockMovement,
  Supplier,
  User,
} from "@/types";

// ---------- Products ----------
export interface ProductQuery {
  search?: string;
  category?: string;
  sort?: string;
  order?: "asc" | "desc";
  low_stock?: boolean;
  expiring?: boolean;
  in_stock?: boolean;
  page?: number;
  limit?: number;
}

export async function fetchProducts(query: ProductQuery = {}): Promise<{ items: Product[]; total: number }> {
  const { data } = await api.get("/api/products", { params: query });
  return data;
}

export async function fetchProductCategories(): Promise<string[]> {
  const { data } = await api.get("/api/products/categories/list");
  return data.categories ?? [];
}

export async function fetchProduct(id: string): Promise<Product> {
  const { data } = await api.get(`/api/products/${id}`);
  return data;
}

export interface ProductPayload {
  name: string;
  category: string;
  brand: string;
  description: string;
  image_url: string;
  purchase_price: number;
  selling_price: number;
  quantity: number;
  min_stock_level: number;
  expiry_date: string | null;
  batch_number: string;
}

export async function createProduct(payload: ProductPayload): Promise<Product> {
  const { data } = await api.post<Product>("/api/products", payload);
  return data;
}

export async function updateProduct(id: string, payload: Partial<ProductPayload>): Promise<Product> {
  const { data } = await api.put<Product>(`/api/products/${id}`, payload);
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete(`/api/products/${id}`);
}

export function productQrUrl(id: string): string {
  const base = (api.defaults.baseURL || "").replace(/\/$/, "");
  return `${base}/api/products/${id}/qr`;
}

export async function decodeQrPayload(payload: string): Promise<Product | null> {
  const cleaned = payload.trim();
  if (cleaned.startsWith("KM|")) {
    return fetchProduct(cleaned.slice(3));
  }
  if (/^[0-9a-f]{24}$/i.test(cleaned)) {
    return fetchProduct(cleaned);
  }
  return null;
}

// ---------- Inventory ----------
export async function fetchInventoryOverview(): Promise<InventoryOverview> {
  const { data } = await api.get("/api/inventory");
  return data;
}

export async function stockIn(product_id: string, quantity: number, note = ""): Promise<unknown> {
  const { data } = await api.post("/api/inventory/stock-in", { product_id, quantity, note });
  return data;
}

export async function stockOut(product_id: string, quantity: number, note = ""): Promise<unknown> {
  const { data } = await api.post("/api/inventory/stock-out", { product_id, quantity, note });
  return data;
}

export async function fetchMovements(params: {
  product_id?: string;
  movement_type?: string;
  limit?: number;
}): Promise<{ items: StockMovement[]; total: number }> {
  const { data } = await api.get("/api/inventory/history", { params });
  return data;
}

// ---------- Purchases ----------
export async function fetchPurchases(params: { date_from?: string; date_to?: string; search?: string }): Promise<{
  items: Purchase[];
  total: number;
}> {
  const { data } = await api.get("/api/purchases", { params });
  return data;
}

export interface PurchasePayload {
  supplier_id?: string | null;
  supplier_name?: string;
  items: { product_id: string; quantity: number; unit_price: number }[];
  purchase_date?: string | null;
  notes?: string;
}

export async function createPurchase(payload: PurchasePayload): Promise<Purchase> {
  const { data } = await api.post<Purchase>("/api/purchases", payload);
  return data;
}

export async function deletePurchase(id: string): Promise<void> {
  await api.delete(`/api/purchases/${id}`);
}

// ---------- Sales ----------
export async function fetchSales(params: { date_from?: string; date_to?: string; search?: string }): Promise<{
  items: Sale[];
  total: number;
}> {
  const { data } = await api.get("/api/sales", { params });
  return data;
}

export interface SalePayload {
  customer_name: string;
  customer_mobile: string;
  items: { product_id: string; quantity: number }[];
  discount: number;
  tax_rate: number;
  payment_method: string;
}

export async function createSale(payload: SalePayload): Promise<Sale> {
  const { data } = await api.post<Sale>("/api/sales", payload);
  return data;
}

export async function deleteSale(id: string): Promise<void> {
  await api.delete(`/api/sales/${id}`);
}

// ---------- Expenses ----------
export async function fetchExpenses(params: { date_from?: string; date_to?: string; category?: string }): Promise<{
  items: Expense[];
  total: number;
}> {
  const { data } = await api.get("/api/expenses", { params });
  return data;
}

export async function fetchExpenseCategories(): Promise<string[]> {
  const { data } = await api.get("/api/expenses/categories");
  return data.categories ?? [];
}

export async function fetchExpenseSummary(): Promise<{
  monthly_total: number;
  yearly_total: number;
  by_month: { month: string; amount: number }[];
  by_year: { year: string; amount: number }[];
}> {
  const { data } = await api.get("/api/expenses/summary");
  return data;
}

export interface ExpensePayload {
  category: string;
  description: string;
  amount: number;
  expense_date?: string | null;
}

export async function createExpense(payload: ExpensePayload): Promise<Expense> {
  const { data } = await api.post<Expense>("/api/expenses", payload);
  return data;
}

export async function updateExpense(id: string, payload: Partial<ExpensePayload>): Promise<Expense> {
  const { data } = await api.put<Expense>(`/api/expenses/${id}`, payload);
  return data;
}

export async function deleteExpense(id: string): Promise<void> {
  await api.delete(`/api/expenses/${id}`);
}

// ---------- Suppliers & customers ----------
export async function fetchSuppliers(search = ""): Promise<{ items: Supplier[]; total: number }> {
  const { data } = await api.get("/api/suppliers", { params: { search } });
  return data;
}

export async function createSupplier(payload: Omit<Supplier, "id">): Promise<Supplier> {
  const { data } = await api.post<Supplier>("/api/suppliers", payload);
  return data;
}

export async function updateSupplier(id: string, payload: Partial<Omit<Supplier, "id">>): Promise<Supplier> {
  const { data } = await api.put<Supplier>(`/api/suppliers/${id}`, payload);
  return data;
}

export async function deleteSupplier(id: string): Promise<void> {
  await api.delete(`/api/suppliers/${id}`);
}

export async function fetchCustomers(search = ""): Promise<{ items: Customer[]; total: number }> {
  const { data } = await api.get("/api/customers", { params: { search } });
  return data;
}

export async function createCustomer(payload: Omit<Customer, "id">): Promise<Customer> {
  const { data } = await api.post<Customer>("/api/customers", payload);
  return data;
}

export async function deleteCustomer(id: string): Promise<void> {
  await api.delete(`/api/customers/${id}`);
}

// ---------- Users & audit ----------
export async function fetchUsers(params: { role?: string; search?: string }): Promise<{ items: User[]; total: number }> {
  const { data } = await api.get("/api/users", { params });
  return data;
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/api/users/${id}`);
}

export async function fetchAuditLogs(params: { action?: string; entity?: string; limit?: number }): Promise<{
  items: AuditLog[];
  total: number;
}> {
  const { data } = await api.get("/api/audit-logs", { params });
  return data;
}
