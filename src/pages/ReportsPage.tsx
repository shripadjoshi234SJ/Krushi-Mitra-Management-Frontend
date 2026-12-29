import { FileDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, ErrorState, LoadingState, PageHeader, PageShell, SectionCard, StatCard } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import {
  fetchExpensesReport,
  fetchInventoryReport,
  fetchProfitReport,
  fetchPurchasesReport,
  fetchSalesReport,
} from "@/services/analytics";
import { apiErrorMessage, downloadPdf } from "@/services/api";
import { compactMoney, dateShort, money, todayInput } from "@/utils/format";
import type { ExpensesReport, InventoryReport, ProfitReport, PurchasesReport, SalesReport } from "@/types";

type Tab = "profit" | "sales" | "purchases" | "expenses" | "inventory";

const TABS: { key: Tab; label: string }[] = [
  { key: "profit", label: "Profit" },
  { key: "sales", label: "Sales" },
  { key: "purchases", label: "Purchases" },
  { key: "expenses", label: "Expenses" },
  { key: "inventory", label: "Inventory" },
];

export default function ReportsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("profit");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState(todayInput());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sales, setSales] = useState<SalesReport | null>(null);
  const [purchases, setPurchases] = useState<PurchasesReport | null>(null);
  const [expenses, setExpenses] = useState<ExpensesReport | null>(null);
  const [profit, setProfit] = useState<ProfitReport | null>(null);
  const [inventory, setInventory] = useState<InventoryReport | null>(null);

  const range = { date_from: dateFrom || undefined, date_to: dateTo || undefined };

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      fetchProfitReport(range),
      fetchSalesReport(range),
      fetchPurchasesReport(range),
      fetchExpensesReport(range),
      fetchInventoryReport(),
    ])
      .then(([profitData, salesData, purchaseData, expenseData, inventoryData]) => {
        setProfit(profitData);
        setSales(salesData);
        setPurchases(purchaseData);
        setExpenses(expenseData);
        setInventory(inventoryData);
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo]);

  const download = async (report: Tab) => {
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo) params.set("date_to", dateTo);
      const query = params.toString();
      await downloadPdf(`/api/reports/${report}/pdf${query ? `?${query}` : ""}`, `krushimitra-${report}-report.pdf`);
      toast.success("PDF downloaded");
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Gross profit = revenue - COGS. Net profit = gross profit - operating expenses."
        actions={
          <button type="button" className="btn-green" onClick={() => void download(tab)}>
            <FileDown className="h-4 w-4" /> Download {tab} PDF
          </button>
        }
      />

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">From</label>
          <input className="input" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input className="input" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={tab === item.key ? "btn-primary" : "btn-outline"}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState label="Generating reports..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setDateTo(todayInput())} />
      ) : !profit || !sales || !expenses || !purchases || !inventory ? (
        <EmptyState title="Reports unavailable" />
      ) : (
        <>
          {tab === "profit" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Revenue (excl. tax)" value={money(profit.summary.revenue)} icon={FileDown} tone="green" />
                <StatCard title="Cost of Goods Sold" value={money(profit.summary.cogs)} icon={FileDown} tone="yellow" />
                <StatCard title="Gross Profit" value={money(profit.summary.gross_profit)} icon={FileDown} tone="green" />
                <StatCard
                  title="Net Profit"
                  value={money(profit.summary.net_profit)}
                  icon={FileDown}
                  tone={profit.summary.net_profit >= 0 ? "green" : "red"}
                  hint={`After ${money(profit.summary.operating_expenses)} operating expenses`}
                />
              </div>
              <SectionCard title="Monthly Profit Breakdown">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={profit.monthly}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => compactMoney(Number(value))} width={70} />
                      <Tooltip formatter={(value: number | string) => money(Number(value))} />
                      <Legend />
                      <Bar dataKey="revenue" fill="#14532D" name="Revenue" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="cogs" fill="#FACC15" name="COGS" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="net_profit" fill="#16A34A" name="Net Profit" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </SectionCard>
              <div className="table-wrap">
                <table className="w-full min-w-[720px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th">Month</th>
                      <th className="th">Revenue</th>
                      <th className="th">COGS</th>
                      <th className="th">Gross Profit</th>
                      <th className="th">Expenses</th>
                      <th className="th">Net Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {profit.monthly.map((row) => (
                      <tr key={row.month}>
                        <td className="td font-semibold">{row.month}</td>
                        <td className="td">{money(row.revenue)}</td>
                        <td className="td">{money(row.cogs)}</td>
                        <td className="td">{money(row.gross_profit)}</td>
                        <td className="td">{money(row.expenses)}</td>
                        <td className={`td font-bold ${row.net_profit >= 0 ? "text-brand-green" : "text-red-600"}`}>{money(row.net_profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-400">
                Inventory purchases ({money(profit.summary.inventory_purchased)}) are capitalised into stock value, not counted as expenses.
              </p>
            </div>
          ) : null}

          {tab === "sales" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Orders" value={sales.summary.orders} icon={FileDown} />
                <StatCard title="Revenue" value={money(sales.summary.revenue)} icon={FileDown} tone="green" />
                <StatCard title="COGS" value={money(sales.summary.cogs)} icon={FileDown} tone="yellow" />
                <StatCard title="Collected (incl. tax)" value={money(sales.summary.collected)} icon={FileDown} tone="blue" />
              </div>
              {sales.rows.length === 0 ? (
                <EmptyState title="No sales in this range" />
              ) : (
                <div className="table-wrap">
                  <table className="w-full min-w-[760px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="th">Invoice</th>
                        <th className="th">Date</th>
                        <th className="th">Customer</th>
                        <th className="th">Total</th>
                        <th className="th">Gross Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sales.rows.map((sale) => (
                        <tr key={sale.id}>
                          <td className="td font-semibold text-brand">{sale.invoice_number}</td>
                          <td className="td">{dateShort(sale.sale_date)}</td>
                          <td className="td">{sale.customer_name}</td>
                          <td className="td">{money(sale.total_amount)}</td>
                          <td className="td">{money(sale.gross_profit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {tab === "purchases" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard title="Purchases" value={purchases.summary.purchases} icon={FileDown} />
                <StatCard title="Total Purchase Value" value={money(purchases.summary.total_amount)} icon={FileDown} tone="blue" />
              </div>
              {purchases.rows.length === 0 ? (
                <EmptyState title="No purchases in this range" />
              ) : (
                <div className="table-wrap">
                  <table className="w-full min-w-[640px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="th">Invoice</th>
                        <th className="th">Date</th>
                        <th className="th">Supplier</th>
                        <th className="th">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchases.rows.map((purchase) => (
                        <tr key={purchase.id}>
                          <td className="td font-semibold text-brand">{purchase.invoice_number}</td>
                          <td className="td">{dateShort(purchase.purchase_date)}</td>
                          <td className="td">{purchase.supplier_name || "-"}</td>
                          <td className="td">{money(purchase.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {tab === "expenses" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard title="Expense Records" value={expenses.summary.count} icon={FileDown} tone="yellow" />
                <StatCard title="Total Expenses" value={money(expenses.summary.total)} icon={FileDown} tone="yellow" />
              </div>
              {expenses.by_category.length > 0 ? (
                <SectionCard title="Expenses by Category">
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={expenses.by_category}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="category" tick={{ fontSize: 9 }} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => compactMoney(Number(value))} width={70} />
                        <Tooltip formatter={(value: number | string) => money(Number(value))} />
                        <Bar dataKey="amount" fill="#FACC15" radius={[4, 4, 0, 0]} name="Amount" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </SectionCard>
              ) : null}
              {expenses.rows.length === 0 ? (
                <EmptyState title="No expenses in this range" />
              ) : (
                <div className="table-wrap">
                  <table className="w-full min-w-[640px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="th">Date</th>
                        <th className="th">Category</th>
                        <th className="th">Description</th>
                        <th className="th">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {expenses.rows.map((expense) => (
                        <tr key={expense.id}>
                          <td className="td">{dateShort(expense.expense_date)}</td>
                          <td className="td">{expense.category}</td>
                          <td className="td">{expense.description || "-"}</td>
                          <td className="td">{money(expense.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {tab === "inventory" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Products" value={inventory.summary.products} icon={FileDown} />
                <StatCard title="Stock Value (cost)" value={money(inventory.summary.stock_value)} icon={FileDown} tone="blue" />
                <StatCard title="Potential Revenue" value={money(inventory.summary.potential_revenue)} icon={FileDown} tone="green" />
                <StatCard title="Low Stock Items" value={inventory.summary.low_stock} icon={FileDown} tone="yellow" />
              </div>
              <div className="table-wrap">
                <table className="w-full min-w-[760px]">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th">Product</th>
                      <th className="th">Category</th>
                      <th className="th">Qty</th>
                      <th className="th">Avg Cost</th>
                      <th className="th">Stock Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inventory.rows.map((product) => (
                      <tr key={product.id}>
                        <td className="td font-semibold">{product.name}</td>
                        <td className="td">{product.category}</td>
                        <td className="td">{product.quantity}</td>
                        <td className="td">{money(product.avg_cost)}</td>
                        <td className="td">{money(product.quantity * product.avg_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </>
      )}
    </PageShell>
  );
}
