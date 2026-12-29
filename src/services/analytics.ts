import { api } from "./api";
import type {
  AssistantReply,
  ExpensesReport,
  FarmerDashboard,
  InventoryReport,
  OwnerDashboard,
  ProfitReport,
  PurchasesReport,
  SalesReport,
} from "@/types";

export async function fetchOwnerDashboard(): Promise<OwnerDashboard> {
  const { data } = await api.get<OwnerDashboard>("/api/dashboard/owner");
  return data;
}

export async function fetchFarmerDashboard(): Promise<FarmerDashboard> {
  const { data } = await api.get<FarmerDashboard>("/api/dashboard/farmer");
  return data;
}

export interface ReportRange {
  date_from?: string;
  date_to?: string;
}

export async function fetchSalesReport(range: ReportRange): Promise<SalesReport> {
  const { data } = await api.get<SalesReport>("/api/reports/sales", { params: range });
  return data;
}

export async function fetchPurchasesReport(range: ReportRange): Promise<PurchasesReport> {
  const { data } = await api.get<PurchasesReport>("/api/reports/purchases", { params: range });
  return data;
}

export async function fetchExpensesReport(range: ReportRange): Promise<ExpensesReport> {
  const { data } = await api.get<ExpensesReport>("/api/reports/expenses", { params: range });
  return data;
}

export async function fetchProfitReport(range: ReportRange): Promise<ProfitReport> {
  const { data } = await api.get<ProfitReport>("/api/reports/profit", { params: range });
  return data;
}

export async function fetchInventoryReport(): Promise<InventoryReport> {
  const { data } = await api.get<InventoryReport>("/api/reports/inventory");
  return data;
}

export async function askAssistant(message: string): Promise<AssistantReply> {
  const { data } = await api.post<AssistantReply>("/api/assistant/chat", { message });
  return data;
}
