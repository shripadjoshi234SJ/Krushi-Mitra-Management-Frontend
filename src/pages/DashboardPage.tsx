import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  Layers,
  Package,
  PieChart as PieIcon,
  Plus,
  ShoppingCart,
  TrendingUp,
  Truck,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, PageShell, SectionCard, StatCard } from "@/components/ui";
import { useI18n } from "@/contexts/I18nContext";
import { fetchOwnerDashboard } from "@/services/analytics";
import { apiErrorMessage } from "@/services/api";
import { compactMoney, dateShort, money } from "@/utils/format";
import { useQuery } from "@/hooks/useDebounce";
import type { OwnerDashboard } from "@/types";

const PIE_COLORS = ["#14532D", "#16A34A", "#22C55E", "#FACC15", "#F59E0B", "#0EA5E9", "#8B5CF6", "#64748B"];

export default function DashboardPage() {
  const { t } = useI18n();
  const { data, loading, error } = useQuery<OwnerDashboard>(() => fetchOwnerDashboard(), []);

  if (loading && !data) return <LoadingState label="Loading dashboard..." />;
  if (error) return <ErrorState message={apiErrorMessage(new Error(error))} onRetry={() => window.location.reload()} />;
  if (!data) return <EmptyState title="Dashboard data unavailable" />;

  const { stats, series, categories, recent_sales: recentSales, recent_purchases: recentPurchases, low_stock: lowStock, expiring, reorder_suggestions: reorder, recent_activity: activity, fast_moving: fastMoving } = data;

  return (
    <PageShell>
      <PageHeader
        title={`${t("dashboard")} - ${data.shop?.name ?? "Krushi Kendra"}`}
        subtitle={t("tagline")}
        actions={
          <>
            <Link to="/products?new=1" className="btn-green">
              <Plus className="h-4 w-4" /> {t("add")} {t("products")}
            </Link>
            <Link to="/sales?new=1" className="btn-primary">
              <ShoppingCart className="h-4 w-4" /> New Sale
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title={t("totalProducts")} value={stats.total_products} icon={Package} hint={`${categories.length} ${t("category")}`} />
        <StatCard title={t("stockValue")} value={money(stats.stock_value)} icon={Layers} hint={`Potential revenue ${compactMoney(stats.potential_revenue)}`} tone="blue" />
        <StatCard title={t("todaysSales")} value={money(stats.todays_sales)} icon={ShoppingCart} hint={`${stats.todays_orders} order(s) today`} tone="green" />
        <StatCard title={t("monthlySales")} value={money(stats.monthly_sales)} icon={TrendingUp} hint={`Revenue ${compactMoney(stats.monthly_revenue)} (excl. tax)`} tone="green" />
        <StatCard title={t("monthlyExpenses")} value={money(stats.monthly_expenses)} icon={Wallet} tone="yellow" />
        <StatCard title={t("netProfit")} value={money(stats.monthly_net_profit)} icon={TrendingUp} tone={stats.monthly_net_profit >= 0 ? "green" : "red"} hint={`Gross ${compactMoney(stats.monthly_gross_profit)} - COGS tracked`} />
        <StatCard title={t("lowStock")} value={stats.low_stock_count} icon={AlertTriangle} tone="yellow" hint="At or below minimum level" />
        <StatCard title={t("expiringSoon")} value={stats.expiring_count} icon={CalendarClock} tone="red" hint="Expiring within 30 days" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title={t("monthlySalesChart")}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => compactMoney(Number(value))} width={70} />
                <Tooltip formatter={(value: number | string) => money(Number(value))} />
                <Bar dataKey="sales" fill="#16A34A" radius={[6, 6, 0, 0]} name="Sales" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title={t("monthlyExpensesChart")}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => compactMoney(Number(value))} width={70} />
                <Tooltip formatter={(value: number | string) => money(Number(value))} />
                <Bar dataKey="expenses" fill="#FACC15" radius={[6, 6, 0, 0]} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title={t("profitAnalysis")}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => compactMoney(Number(value))} width={70} />
                <Tooltip formatter={(value: number | string) => money(Number(value))} />
                <Legend />
                <Line type="monotone" dataKey="sales" stroke="#14532D" strokeWidth={2.5} name="Sales" dot={false} />
                <Line type="monotone" dataKey="expenses" stroke="#FACC15" strokeWidth={2.5} name="Expenses" dot={false} />
                <Line type="monotone" dataKey="profit" stroke="#16A34A" strokeWidth={2.5} name="Net Profit" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title={t("categoryDistribution")}>
          {categories.length === 0 ? (
            <EmptyState title="Add products to see category distribution" />
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categories} dataKey="count" nameKey="category" innerRadius={45} outerRadius={80} paddingAngle={3}>
                      {categories.map((entry, index) => (
                        <Cell key={entry.category} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title={t("recentSales")}
          actions={
            <Link to="/sales" className="flex items-center gap-1 text-xs font-semibold text-brand-green hover:underline">
              {t("viewAll")} <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          {recentSales.length === 0 ? (
            <EmptyState title="No sales recorded yet" hint="Create your first invoice from the Sales module." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentSales.map((sale) => (
                <li key={sale.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-text">{sale.invoice_number} - {sale.customer_name}</p>
                    <p className="text-xs text-slate-400">{dateShort(sale.sale_date)} · {sale.items.length} item(s)</p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-brand-green">{money(sale.total_amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title={t("recentPurchases")}
          actions={
            <Link to="/purchases" className="flex items-center gap-1 text-xs font-semibold text-brand-green hover:underline">
              {t("viewAll")} <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          {recentPurchases.length === 0 ? (
            <EmptyState title="No purchases recorded yet" hint="Record supplier purchases to build inventory." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentPurchases.map((purchase) => (
                <li key={purchase.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-text">{purchase.invoice_number} - {purchase.supplier_name || "Supplier"}</p>
                    <p className="text-xs text-slate-400">{dateShort(purchase.purchase_date)} · {purchase.items.length} item(s)</p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-brand">{money(purchase.total_amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title={`${t("lowStock")} & ${t("expiringSoon")}`}>
          {lowStock.length === 0 && expiring.length === 0 ? (
            <EmptyState title="No stock or expiry alerts" hint="Alerts appear when stock is low or expiry is within 30 days." />
          ) : (
            <ul className="space-y-2">
              {lowStock.slice(0, 5).map((product) => (
                <li key={`low-${product.id}`} className="flex items-center justify-between rounded-xl bg-yellow-50 px-3 py-2 text-sm">
                  <span className="truncate font-medium text-yellow-800">{product.name}</span>
                  <Badge tone="yellow">Qty {product.quantity} / min {product.min_stock_level}</Badge>
                </li>
              ))}
              {expiring.slice(0, 5).map((product) => (
                <li key={`exp-${product.id}`} className="flex items-center justify-between rounded-xl bg-red-50 px-3 py-2 text-sm">
                  <span className="truncate font-medium text-red-700">{product.name}</span>
                  <Badge tone="red">{product.expired ? "Expired" : `${product.days_left ?? 0}d left`}</Badge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title={t("reorderSuggestions")}>
          {reorder.length === 0 ? (
            <EmptyState title="No reorder suggestions" hint="Suggestions appear from 90-day sales velocity and minimum stock levels." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {reorder.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-text">{item.name}</p>
                    <p className="text-xs text-slate-400">
                      Sales rate {item.monthly_sales_rate}/month · current {item.quantity}
                    </p>
                  </div>
                  <Badge tone="green">Order {item.suggested_quantity}</Badge>
                </li>
              ))}
            </ul>
          )}
          {fastMoving.length > 0 ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
              <BarChart3 className="h-3.5 w-3.5 text-brand-green" />
              Fast moving: {fastMoving.map((item) => item.name).join(", ")}
            </p>
          ) : null}
        </SectionCard>
      </div>

      <SectionCard title={t("recentActivity")}>
        {activity.length === 0 ? (
          <EmptyState title="No activity yet" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {activity.map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="truncate">
                  <span className="font-semibold capitalize text-brand">{log.action.replace("_", " ")}</span>{" "}
                  <span className="text-slate-400">{log.entity}</span> · {log.user_name}
                </span>
                <span className="shrink-0 text-xs text-slate-400">{dateShort(log.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/purchases?new=1" className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
          <Truck className="h-8 w-8 text-brand-green" />
          <span className="text-sm font-semibold text-brand">Record Purchase</span>
        </Link>
        <Link to="/expenses" className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
          <Wallet className="h-8 w-8 text-brand-yellow" />
          <span className="text-sm font-semibold text-brand">Add Expense</span>
        </Link>
        <Link to="/reports" className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
          <PieIcon className="h-8 w-8 text-brand" />
          <span className="text-sm font-semibold text-brand">Open Reports</span>
        </Link>
        <Link to="/assistant" className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
          <TrendingUp className="h-8 w-8 text-brand-green" />
          <span className="text-sm font-semibold text-brand">Ask AI Assistant</span>
        </Link>
      </div>
    </PageShell>
  );
}
