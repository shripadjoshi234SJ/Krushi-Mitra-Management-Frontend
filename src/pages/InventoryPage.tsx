import { ArrowDownCircle, ArrowUpCircle, CalendarClock, PackageSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, EmptyState, ErrorState, FieldError, LoadingState, Modal, PageHeader, PageShell, SectionCard, StatCard } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import {
  fetchInventoryOverview,
  fetchMovements,
  fetchProducts,
  stockIn,
  stockOut,
} from "@/services/resources";
import { apiErrorMessage } from "@/services/api";
import { dateTime, money } from "@/utils/format";
import type { InventoryOverview, Product, StockMovement } from "@/types";

export default function InventoryPage() {
  const toast = useToast();
  const [overview, setOverview] = useState<InventoryOverview | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [movementType, setMovementType] = useState("");
  const [adjust, setAdjust] = useState<{ mode: "in" | "out"; product: Product | null; quantity: number; note: string }>({
    mode: "in",
    product: null,
    quantity: 1,
    note: "",
  });
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, movementData, productData] = await Promise.all([
        fetchInventoryOverview(),
        fetchMovements({ limit: 100 }),
        fetchProducts({ limit: 200, sort: "name", order: "asc" }),
      ]);
      setOverview(overviewData);
      setMovements(movementData.items);
      setProducts(productData.items);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    fetchMovements({ movement_type: movementType || undefined, limit: 100 })
      .then((data) => setMovements(data.items))
      .catch(() => undefined);
  }, [movementType]);

  const submitAdjust = async (event: React.FormEvent) => {
    event.preventDefault();
    const { mode, product, quantity, note } = adjust;
    if (!product) {
      setAdjustError("Select a product");
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setAdjustError("Quantity must be greater than zero");
      return;
    }
    if (mode === "out" && quantity > product.quantity) {
      setAdjustError(`Only ${product.quantity} unit(s) available - stock cannot go negative`);
      return;
    }
      setSaving(true);
    setAdjustError(null);
    try {
      if (mode === "in") await stockIn(product.id, quantity, note);
      else await stockOut(product.id, quantity, note);
      toast.success(mode === "in" ? "Stock added" : "Stock removed");
      setAdjust({ mode: "in", product: null, quantity: 1, note: "" });
      setAdjustOpen(false);
      await load();
    } catch (err) {
      setAdjustError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !overview) return <LoadingState label="Loading inventory..." />;
  if (error && !overview) return <ErrorState message={error} onRetry={() => void load()} />;

  const stats = overview?.stats;

  return (
    <PageShell>
      <PageHeader
        title="Inventory Control"
        subtitle="Stock movements, low stock alerts, expiry tracking and manual adjustments"
        actions={
          <>
            <button type="button" className="btn-green" onClick={() => { setAdjustError(null); setAdjust({ mode: "in", product: null, quantity: 1, note: "" }); setAdjustOpen(true); }}>
              <ArrowUpCircle className="h-4 w-4" /> Stock In
            </button>
            <button type="button" className="btn-primary" onClick={() => { setAdjustError(null); setAdjust({ mode: "out", product: null, quantity: 1, note: "" }); setAdjustOpen(true); }}>
              <ArrowDownCircle className="h-4 w-4" /> Stock Out
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Products" value={stats?.total_products ?? 0} icon={PackageSearch} />
        <StatCard title="Stock Value" value={money(stats?.stock_value)} icon={PackageSearch} tone="blue" hint={`Potential revenue ${money(stats?.potential_revenue)}`} />
        <StatCard title="Low Stock Items" value={stats?.low_stock_count ?? 0} icon={ArrowDownCircle} tone="yellow" />
        <StatCard title="Expiring / Expired" value={`${stats?.expiring_count ?? 0} / ${stats?.expired_count ?? 0}`} icon={CalendarClock} tone="red" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Low Stock Alerts">
          {!overview || overview.low_stock.length === 0 ? (
            <EmptyState title="No low stock products" hint="Products appear here when quantity falls to minimum level." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {overview.low_stock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="truncate font-semibold text-brand-text">{product.name}</span>
                  <Badge tone="yellow">Qty {product.quantity} / min {product.min_stock_level}</Badge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Expiry Alerts (30 days)">
          {!overview || overview.expiring.length === 0 ? (
            <EmptyState title="No expiry alerts" hint="Set expiry dates on products to track them here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {overview.expiring.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="truncate font-semibold text-brand-text">{product.name}</span>
                  <Badge tone={product.expired ? "red" : "yellow"}>
                    {product.expired ? "Expired" : `${product.days_left ?? 0} days left`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Stock Movement History"
        actions={
          <select className="input max-w-[170px] py-1.5 text-xs" value={movementType} onChange={(e) => setMovementType(e.target.value)}>
            <option value="">All movement types</option>
            <option value="purchase">Purchases</option>
            <option value="sale">Sales</option>
            <option value="in">Manual stock in</option>
            <option value="out">Manual stock out</option>
            <option value="initial">Opening stock</option>
          </select>
        }
      >
        {movements.length === 0 ? (
          <EmptyState title="No stock movements yet" hint="Movements are recorded automatically for purchases and sales." />
        ) : (
          <div className="table-wrap">
            <table className="w-full min-w-[760px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">Product</th>
                  <th className="th">Type</th>
                  <th className="th">Change</th>
                  <th className="th">Balance</th>
                  <th className="th">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((movement) => (
                  <tr key={movement.id} className="hover:bg-brand-light/40">
                    <td className="td text-xs text-slate-400">{dateTime(movement.created_at)}</td>
                    <td className="td font-semibold">{movement.product_name}</td>
                    <td className="td">
                      <Badge tone={movement.type === "sale" || movement.type === "out" ? "red" : movement.type === "purchase" ? "slate" : "green"}>
                        {movement.type}
                      </Badge>
                    </td>
                    <td className="td">{movement.type === "sale" || movement.type === "out" ? "-" : "+"}{movement.quantity}</td>
                    <td className="td">{movement.new_qty}</td>
                    <td className="td text-xs text-slate-400">{movement.note || movement.reference || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal
        open={adjustOpen}
        title={adjust.mode === "in" ? "Stock In - add quantity" : "Stock Out - remove quantity"}
        onClose={() => setAdjustOpen(false)}
      >
        <form onSubmit={submitAdjust} className="space-y-4">
          <div>
            <label className="label">Product</label>
            <select
              className="input"
              value={adjust.product?.id ?? ""}
              onChange={(e) => setAdjust({ ...adjust, product: products.find((p) => p.id === e.target.value) ?? null })}
              required
            >
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} (qty {product.quantity})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Quantity</label>
            <input
              className="input"
              type="number"
              min={1}
              max={adjust.mode === "out" ? adjust.product?.quantity ?? undefined : undefined}
              value={adjust.quantity}
              onChange={(e) => setAdjust({ ...adjust, quantity: Number(e.target.value) })}
              required
            />
          </div>
          <div>
            <label className="label">Note</label>
            <input className="input" placeholder="Reason for adjustment" value={adjust.note} onChange={(e) => setAdjust({ ...adjust, note: e.target.value })} />
          </div>
          <FieldError message={adjustError ?? undefined} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setAdjustOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Applying..." : adjust.mode === "in" ? "Add stock" : "Remove stock"}
            </button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
