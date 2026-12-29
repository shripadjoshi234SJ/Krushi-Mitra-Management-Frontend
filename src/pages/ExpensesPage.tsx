import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, EmptyState, ErrorState, FieldError, LoadingState, Modal, PageHeader, PageShell, SectionCard, StatCard } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import { apiErrorMessage } from "@/services/api";
import {
  createExpense,
  deleteExpense,
  fetchExpenseCategories,
  fetchExpenseSummary,
  fetchExpenses,
  updateExpense,
} from "@/services/resources";
import { compactMoney, dateShort, money, toDateInput, todayInput } from "@/utils/format";
import type { Expense } from "@/types";

interface FormState {
  id?: string;
  category: string;
  description: string;
  amount: number;
  expense_date: string;
}

export default function ExpensesPage() {
  const toast = useToast();
  const [items, setItems] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [summary, setSummary] = useState<{ monthly_total: number; yearly_total: number; by_month: { month: string; amount: number }[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [expenseData, summaryData] = await Promise.all([
        fetchExpenses({ date_from: dateFrom || undefined, date_to: dateTo || undefined, category: categoryFilter || undefined }),
        fetchExpenseSummary(),
      ]);
      setItems(expenseData.items);
      setSummary(summaryData);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    fetchExpenseCategories().then(setCategories).catch(() => setCategories([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo, categoryFilter]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (!form.category || form.amount <= 0) {
      setFormError("Choose a category and enter an amount greater than zero");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        category: form.category,
        description: form.description,
        amount: Number(form.amount),
        expense_date: form.expense_date ? new Date(`${form.expense_date}T10:00:00`).toISOString() : null,
      };
      if (form.id) await updateExpense(form.id, payload);
      else await createExpense(payload);
      toast.success(form.id ? "Expense updated" : "Expense added");
      setForm(null);
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const chartData = (summary?.by_month ?? []).slice(-12).map((row) => ({ month: row.month.slice(5), amount: row.amount }));

  return (
    <PageShell>
      <PageHeader
        title="Expense Management"
        subtitle="Shop rent, bills, salaries, transport and other operating costs"
        actions={
          <button
            type="button"
            className="btn-green"
            onClick={() => { setFormError(null); setForm({ category: categories[0] ?? "Shop Rent", description: "", amount: 0, expense_date: todayInput() }); }}
          >
            <Plus className="h-4 w-4" /> Add Expense
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="This Month" value={money(summary?.monthly_total)} icon={Wallet} />
        <StatCard title="This Year" value={money(summary?.yearly_total)} icon={Wallet} tone="blue" />
        <StatCard title="Records Listed" value={items.length} icon={Pencil} tone="yellow" />
      </div>

      <SectionCard title="Monthly Expense Trend">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => compactMoney(Number(value))} width={70} />
              <Tooltip formatter={(value: number | string) => money(Number(value))} />
              <Bar dataKey="amount" fill="#FACC15" radius={[6, 6, 0, 0]} name="Expenses" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">From</label>
          <input className="input" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input className="input" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <div>
          <label className="label">Category</label>
          <select className="input" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn-outline" onClick={() => { setDateFrom(""); setDateTo(""); setCategoryFilter(""); }}>
          Clear filters
        </button>
      </div>

      {loading ? (
        <LoadingState label="Loading expenses..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No expenses found" hint="Track operating costs to compute accurate net profit." />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[760px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Date</th>
                <th className="th">Category</th>
                <th className="th">Description</th>
                <th className="th">Amount</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((expense) => (
                <tr key={expense.id} className="hover:bg-brand-light/40">
                  <td className="td">{dateShort(expense.expense_date)}</td>
                  <td className="td"><Badge tone="slate">{expense.category}</Badge></td>
                  <td className="td">{expense.description || "-"}</td>
                  <td className="td font-semibold">{money(expense.amount)}</td>
                  <td className="td">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="btn-ghost px-2"
                        title="Edit expense"
                        onClick={() => { setFormError(null); setForm({ id: expense.id, category: expense.category, description: expense.description, amount: expense.amount, expense_date: toDateInput(expense.expense_date) || todayInput() }); }}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-2 text-red-500"
                        title="Delete expense"
                        onClick={async () => {
                          try {
                            await deleteExpense(expense.id);
                            toast.success("Expense deleted");
                            await load();
                          } catch (err) {
                            toast.error(apiErrorMessage(err));
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(form)} title={form?.id ? "Edit Expense" : "Add Expense"} onClose={() => setForm(null)}>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Category</label>
            <select className="input" value={form?.category ?? ""} onChange={(e) => form && setForm({ ...form, category: e.target.value })}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Amount (₹)</label>
            <input className="input" type="number" min={0.01} step="0.01" value={form?.amount ?? 0} onChange={(e) => form && setForm({ ...form, amount: Number(e.target.value) })} required />
          </div>
          <div>
            <label className="label">Date</label>
            <input className="input" type="date" value={form?.expense_date ?? todayInput()} onChange={(e) => form && setForm({ ...form, expense_date: e.target.value })} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[64px]" value={form?.description ?? ""} onChange={(e) => form && setForm({ ...form, description: e.target.value })} />
          </div>
          <FieldError message={formError ?? undefined} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setForm(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Saving..." : form?.id ? "Save changes" : "Add expense"}
            </button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
