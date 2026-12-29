import { FileDown, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge, EmptyState, ErrorState, FieldError, LoadingState, Modal, PageHeader, PageShell, StatCard } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import { downloadPdf, apiErrorMessage } from "@/services/api";
import {
  createPurchase,
  deletePurchase,
  fetchProducts,
  fetchPurchases,
  fetchSuppliers,
  type PurchasePayload,
} from "@/services/resources";
import { dateShort, money, todayInput } from "@/utils/format";
import type { Product, Purchase, Supplier } from "@/types";

interface DraftLine {
  product_id: string;
  quantity: number;
  unit_price: number;
}

export default function PurchasesPage() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [items, setItems] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Purchase | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([{ product_id: "", quantity: 1, unit_price: 0 }]);
  const [purchaseDate, setPurchaseDate] = useState(todayInput());
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPurchases({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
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
    Promise.all([fetchProducts({ limit: 200, sort: "name", order: "asc", in_stock: false }), fetchSuppliers()])
      .then(([productData, supplierData]) => {
        setProducts(productData.items);
        setSuppliers(supplierData.items);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setLines([{ product_id: "", quantity: 1, unit_price: 0 }]);
    setSupplierId("");
    setSupplierName("");
    setPurchaseDate(todayInput());
    setNotes("");
    setFormError(null);
    setCreateOpen(true);
  };

  const draftTotal = lines.reduce((sum, line) => sum + line.quantity * line.unit_price, 0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = lines.filter((line) => line.product_id && line.quantity > 0);
    if (cleaned.length === 0) {
      setFormError("Add at least one product line");
      return;
    }
    if (cleaned.some((line) => line.quantity <= 0)) {
      setFormError("Quantities must be greater than zero");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: PurchasePayload = {
        supplier_id: supplierId || null,
        supplier_name: supplierName,
        items: cleaned.map((line) => ({
          product_id: line.product_id,
          quantity: Number(line.quantity),
          unit_price: Number(line.unit_price),
        })),
        purchase_date: purchaseDate ? new Date(`${purchaseDate}T10:00:00`).toISOString() : null,
        notes,
      };
      const created = await createPurchase(payload);
      toast.success(`Purchase ${created.invoice_number} recorded and stock updated`);
      setCreateOpen(false);
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const totalAmount = items.reduce((sum, purchase) => sum + purchase.total_amount, 0);

  return (
    <PageShell>
      <PageHeader
        title="Purchase Management"
        subtitle={`${items.length} purchase(s) recorded - inventory and weighted average cost update automatically`}
        actions={
          <button type="button" className="btn-green" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Record Purchase
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Purchases Listed" value={items.length} icon={Plus} />
        <StatCard title="Total Value" value={money(totalAmount)} icon={FileDown} tone="blue" />
        <StatCard title="Suppliers" value={suppliers.length} icon={Plus} tone="yellow" />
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
        <LoadingState label="Loading purchases..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No purchases found" hint="Record supplier purchases to increase stock and cost basis." />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[760px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Invoice</th>
                <th className="th">Supplier</th>
                <th className="th">Date</th>
                <th className="th">Items</th>
                <th className="th">Total</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((purchase) => (
                <tr key={purchase.id} className="hover:bg-brand-light/40">
                  <td className="td font-semibold text-brand">{purchase.invoice_number}</td>
                  <td className="td">{purchase.supplier_name || "-"}</td>
                  <td className="td">{dateShort(purchase.purchase_date)}</td>
                  <td className="td">{purchase.items.length}</td>
                  <td className="td font-semibold">{money(purchase.total_amount)}</td>
                  <td className="td">
                    <div className="flex items-center gap-1">
                      <button type="button" className="btn-ghost px-2 text-xs" onClick={() => setDetail(purchase)}>
                        View
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-2"
                        title="Download invoice"
                        onClick={() => void downloadPdf(`/api/purchases/${purchase.id}/pdf`, `${purchase.invoice_number}.pdf`)}
                      >
                        <FileDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-2 text-red-500"
                        title="Delete purchase record"
                        onClick={async () => {
                          try {
                            await deletePurchase(purchase.id);
                            toast.success("Purchase record deleted");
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

      <Modal open={createOpen} title="Record New Purchase" onClose={() => setCreateOpen(false)} wide>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Supplier</label>
              <select className="input" value={supplierId} onChange={(e) => {
                setSupplierId(e.target.value);
                const found = suppliers.find((s) => s.id === e.target.value);
                setSupplierName(found?.name ?? "");
              }}>
                <option value="">Select supplier (optional)</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Supplier Name (if not listed)</label>
              <input className="input" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} placeholder="e.g. Bayer Distributors" />
            </div>
            <div>
              <label className="label">Purchase Date</label>
              <input className="input" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
            </div>
          </div>

          <div className="space-y-3">
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
                <select
                  className="input"
                  value={line.product_id}
                  onChange={(e) => {
                    const productId = e.target.value;
                    const product = products.find((p) => p.id === productId);
                    const next = [...lines];
                    next[index] = {
                      product_id: productId,
                      quantity: line.quantity,
                      unit_price: product ? product.purchase_price : line.unit_price,
                    };
                    setLines(next);
                  }}
                >
                  <option value="">Select product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} (stock {product.quantity})
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  type="number"
                  min={1}
                  placeholder="Qty"
                  value={line.quantity}
                  onChange={(e) => {
                    const next = [...lines];
                    next[index] = { ...line, quantity: Number(e.target.value) };
                    setLines(next);
                  }}
                />
                <input
                  className="input"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Unit price"
                  value={line.unit_price}
                  onChange={(e) => {
                    const next = [...lines];
                    next[index] = { ...line, unit_price: Number(e.target.value) };
                    setLines(next);
                  }}
                />
                <button
                  type="button"
                  className="btn-ghost px-3 text-red-500"
                  onClick={() => setLines(lines.length > 1 ? lines.filter((_, i) => i !== index) : lines)}
                  title="Remove line"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn-outline"
              onClick={() => setLines([...lines, { product_id: "", quantity: 1, unit_price: 0 }])}
            >
              + Add product line
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-brand-light px-4 py-3">
            <span className="text-sm font-semibold text-brand">Draft total</span>
            <span className="text-lg font-extrabold text-brand">{money(draftTotal)}</span>
          </div>

          <div>
            <label className="label">Notes</label>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional invoice / transport notes" />
          </div>

          <FieldError message={formError ?? undefined} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Saving purchase..." : "Save purchase & update stock"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} title={`Purchase ${detail?.invoice_number ?? ""}`} onClose={() => setDetail(null)} wide>
        {detail ? (
          <div className="space-y-4">
            <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
              <p><strong>Supplier:</strong> {detail.supplier_name || "-"}</p>
              <p><strong>Date:</strong> {dateShort(detail.purchase_date)}</p>
              <p><strong>Total:</strong> {money(detail.total_amount)}</p>
              <p><strong>Notes:</strong> {detail.notes || "-"}</p>
            </div>
            <div className="table-wrap">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="th">Product</th>
                    <th className="th">Qty</th>
                    <th className="th">Unit Price</th>
                    <th className="th">Total</th>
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
            <div className="flex justify-end">
              <button type="button" className="btn-outline" onClick={() => void downloadPdf(`/api/purchases/${detail.id}/pdf`, `${detail.invoice_number}.pdf`)}>
                <FileDown className="h-4 w-4" /> Download Invoice PDF
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </PageShell>
  );
}
