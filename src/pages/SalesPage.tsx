import { FileDown, Plus, Printer, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge, EmptyState, ErrorState, FieldError, LoadingState, Modal, PageHeader, PageShell, StatCard } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import { apiErrorMessage, downloadPdf } from "@/services/api";
import { createSale, deleteSale, fetchProducts, fetchSales, type SalePayload } from "@/services/resources";
import { dateShort, money, todayInput } from "@/utils/format";
import type { Product, Sale } from "@/types";

interface DraftLine {
  product_id: string;
  quantity: number;
}

export default function SalesPage() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [items, setItems] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Sale | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [lines, setLines] = useState<DraftLine[]>([{ product_id: "", quantity: 1 }]);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerMobile, setCustomerMobile] = useState("");
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [saleDate, setSaleDate] = useState(todayInput());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSales({ date_from: dateFrom || undefined, date_to: dateTo || undefined });
      setItems(result.items);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo]);

  useEffect(() => {
    if (params.get("new") === "1") openCreate();
    fetchProducts({ limit: 200, sort: "name", order: "asc", in_stock: true })
      .then((data) => setProducts(data.items))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setLines([{ product_id: "", quantity: 1 }]);
    setCustomerName("Walk-in Customer");
    setCustomerMobile("");
    setDiscount(0);
    setTaxRate(0);
    setPaymentMethod("cash");
    setSaleDate(todayInput());
    setFormError(null);
    setCreateOpen(true);
  };

  const priceMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((product) => map.set(product.id, product));
    return map;
  }, [products]);

  const computed = useMemo(() => {
    const subtotal = lines.reduce((sum, line) => {
      const product = priceMap.get(line.product_id);
      return sum + (product ? product.selling_price * line.quantity : 0);
    }, 0);
    const cappedDiscount = Math.min(discount, subtotal);
    const taxable = subtotal - cappedDiscount;
    const tax = (taxable * taxRate) / 100;
    return { subtotal, discount: cappedDiscount, taxable, tax, total: taxable + tax };
  }, [lines, priceMap, discount, taxRate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = lines.filter((line) => line.product_id && line.quantity > 0);
    if (cleaned.length === 0) {
      setFormError("Add at least one product to the invoice");
      return;
    }
    const insufficient = cleaned.find((line) => {
      const product = priceMap.get(line.product_id);
      return !product || line.quantity > product.quantity;
    });
    if (insufficient) {
      const product = priceMap.get(insufficient.product_id);
      setFormError(`Insufficient stock for ${product?.name ?? "selected product"} (available ${product?.quantity ?? 0})`);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: SalePayload = {
        customer_name: customerName || "Walk-in Customer",
        customer_mobile: customerMobile,
        items: cleaned.map((line) => ({ product_id: line.product_id, quantity: Number(line.quantity) })),
        discount: Number(discount),
        tax_rate: Number(taxRate),
        payment_method: paymentMethod,
      };
      const created = await createSale(payload);
      toast.success(`Sale ${created.invoice_number} completed - stock updated`);
      setCreateOpen(false);
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const totalSales = items.reduce((sum, sale) => sum + sale.total_amount, 0);
  const totalCogs = items.reduce((sum, sale) => sum + sale.cogs, 0);
  const totalGross = items.reduce((sum, sale) => sum + sale.gross_profit, 0);

  return (
    <PageShell>
      <PageHeader
        title="Sales Management"
        subtitle={`${items.length} invoice(s) in the selected range`}
        actions={
          <button type="button" className="btn-green" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New Sale Invoice
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Invoices" value={items.length} icon={ShoppingCart} />
        <StatCard title="Collected (incl. tax)" value={money(totalSales)} icon={FileDown} tone="blue" />
        <StatCard title="Cost of Goods Sold" value={money(totalCogs)} icon={ShoppingCart} tone="yellow" />
        <StatCard title="Gross Profit" value={money(totalGross)} icon={Plus} tone={totalGross >= 0 ? "green" : "red"} />
      </div>

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">From</label>
          <input className="input" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input className="input" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <button type="button" className="btn-outline" onClick={() => { setDateFrom(""); setDateTo(""); }}>
          Clear dates
        </button>
      </div>

      {loading ? (
        <LoadingState label="Loading sales..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No sales found" hint="Create an invoice - stock validation and profit snapshots happen automatically." />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[860px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Invoice</th>
                <th className="th">Customer</th>
                <th className="th">Date</th>
                <th className="th">Items</th>
                <th className="th">Total</th>
                <th className="th">Gross Profit</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((sale) => (
                <tr key={sale.id} className="hover:bg-brand-light/40">
                  <td className="td font-semibold text-brand">{sale.invoice_number}</td>
                  <td className="td">{sale.customer_name}</td>
                  <td className="td">{dateShort(sale.sale_date)}</td>
                  <td className="td">{sale.items.length}</td>
                  <td className="td font-semibold">{money(sale.total_amount)}</td>
                  <td className="td">
                    <Badge tone={sale.gross_profit >= 0 ? "green" : "red"}>{money(sale.gross_profit)}</Badge>
                  </td>
                  <td className="td">
                    <div className="flex items-center gap-1">
                      <button type="button" className="btn-ghost px-2 text-xs" onClick={() => setDetail(sale)}>
                        View
                      </button>
                      <button type="button" className="btn-ghost px-2" title="Download invoice PDF" onClick={() => void downloadPdf(`/api/sales/${sale.id}/pdf`, `${sale.invoice_number}.pdf`)}>
                        <FileDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-2 text-red-500"
                        title="Delete sale record"
                        onClick={async () => {
                          try {
                            await deleteSale(sale.id);
                            toast.success("Sale record deleted");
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

      <Modal open={createOpen} title="Create Sales Invoice" onClose={() => setCreateOpen(false)} wide>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Customer Name</label>
              <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div>
              <label className="label">Customer Mobile</label>
              <input className="input" value={customerMobile} onChange={(e) => setCustomerMobile(e.target.value)} placeholder="Optional" />
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="credit">Credit (Udhaar)</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {lines.map((line, index) => {
              const product = priceMap.get(line.product_id);
              return (
                <div key={index} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
                  <select
                    className="input"
                    value={line.product_id}
                    onChange={(e) => {
                      const next = [...lines];
                      next[index] = { ...line, product_id: e.target.value };
                      setLines(next);
                    }}
                  >
                    <option value="">Select product</option>
                    {products.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name} - {money(option.selling_price)} (stock {option.quantity})
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={product?.quantity ?? undefined}
                    placeholder="Qty"
                    value={line.quantity}
                    onChange={(e) => {
                      const next = [...lines];
                      next[index] = { ...line, quantity: Number(e.target.value) };
                      setLines(next);
                    }}
                  />
                  <div className="flex items-center px-2 text-sm font-semibold text-brand">
                    {product ? money(product.selling_price * line.quantity) : "-"}
                  </div>
                  <button
                    type="button"
                    className="btn-ghost px-3 text-red-500"
                    title="Remove line"
                    onClick={() => setLines(lines.length > 1 ? lines.filter((_, i) => i !== index) : lines)}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
            <button type="button" className="btn-outline" onClick={() => setLines([...lines, { product_id: "", quantity: 1 }])}>
              + Add product line
            </button>
          </div>

          <div className="grid gap-3 rounded-xl bg-brand-light/60 p-4 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              <div>
                <label className="label">Discount (₹)</label>
                <input className="input" type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
              </div>
              <div>
                <label className="label">Tax Rate (%)</label>
                <input className="input" type="number" min={0} max={100} step="0.01" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
              </div>
            </div>
            <p className="text-sm text-slate-600">Subtotal: <strong>{money(computed.subtotal)}</strong></p>
            <p className="text-sm text-slate-600">Discount: <strong>{money(computed.discount)}</strong></p>
            <p className="text-sm text-slate-600">Tax ({taxRate}%): <strong>{money(computed.tax)}</strong></p>
            <p className="text-lg font-extrabold text-brand">Grand Total: {money(computed.total)}</p>
          </div>

          <FieldError message={formError ?? undefined} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Completing sale..." : "Complete sale & update stock"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} title={`Invoice ${detail?.invoice_number ?? ""}`} onClose={() => setDetail(null)} wide>
        {detail ? (
          <div className="space-y-4">
            <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
              <p><strong>Customer:</strong> {detail.customer_name} {detail.customer_mobile ? `(${detail.customer_mobile})` : ""}</p>
              <p><strong>Date:</strong> {dateShort(detail.sale_date)}</p>
              <p><strong>Payment:</strong> {detail.payment_method}</p>
              <p><strong>COGS:</strong> {money(detail.cogs)}</p>
            </div>
            <div className="table-wrap">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="th">Product</th>
                    <th className="th">Qty</th>
                    <th className="th">Unit Price</th>
                    <th className="th">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detail.items.map((item, index) => (
                    <tr key={`${item.product_id}-${index}`}>
                      <td className="td">{item.name}</td>
                      <td className="td">{item.quantity}</td>
                      <td className="td">{money(item.unit_price)}</td>
                      <td className="td font-semibold">{money(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-1 text-sm text-slate-600">
              <p>Subtotal: {money(detail.subtotal)}</p>
              <p>Discount: {money(detail.discount)}</p>
              <p>Tax ({detail.tax_rate}%): {money(detail.tax_amount)}</p>
              <p className="text-lg font-extrabold text-brand">Grand Total: {money(detail.total_amount)}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print
              </button>
              <button type="button" className="btn-green" onClick={() => void downloadPdf(`/api/sales/${detail.id}/pdf`, `${detail.invoice_number}.pdf`)}>
                <FileDown className="h-4 w-4" /> Download Invoice PDF
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </PageShell>
  );
}
