import { motion } from "framer-motion";
import { Pencil, Plus, QrCode, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge, EmptyState, ErrorState, FieldError, LoadingState, Modal, PageHeader, PageShell } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useDebounce } from "@/hooks/useDebounce";
import {
  createProduct,
  deleteProduct,
  fetchProductCategories,
  fetchProducts,
  productQrUrl,
  updateProduct,
  type ProductPayload,
} from "@/services/resources";
import { apiErrorMessage } from "@/services/api";
import { dateShort, money, toDateInput } from "@/utils/format";
import type { Product } from "@/types";

type FormState = ProductPayload & { id?: string };

const emptyForm: FormState = {
  name: "",
  category: "",
  brand: "",
  description: "",
  image_url: "",
  purchase_price: 0,
  selling_price: 0,
  quantity: 0,
  min_stock_level: 5,
  expiry_date: null,
  batch_number: "",
};

export default function ProductsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [sort, setSort] = useState("created_at");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [lowOnly, setLowOnly] = useState(false);
  const [expiringOnly, setExpiringOnly] = useState(false);
  const debouncedSearch = useDebounce(search);
  const isFarmer = user?.role === "farmer";

  const [modalOpen, setModalOpen] = useState(false);
  const [qrProduct, setQrProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchProducts({
        search: debouncedSearch || undefined,
        category: category || undefined,
        sort,
        order,
        low_stock: lowOnly || undefined,
        expiring: expiringOnly || undefined,
        limit: 200,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, category, sort, order, lowOnly, expiringOnly]);

  useEffect(() => {
    fetchProductCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
    if (params.get("new") === "1") openCreate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      category: product.category,
      brand: product.brand,
      description: product.description,
      image_url: product.image_url,
      purchase_price: product.purchase_price,
      selling_price: product.selling_price,
      quantity: product.quantity,
      min_stock_level: product.min_stock_level,
      expiry_date: toDateInput(product.expiry_date) || null,
      batch_number: product.batch_number,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.category.trim()) {
      setFormError("Name and category are required");
      return;
    }
    if (form.selling_price <= 0) {
      setFormError("Selling price must be greater than zero");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: ProductPayload = {
        name: form.name.trim(),
        category: form.category.trim(),
        brand: form.brand,
        description: form.description,
        image_url: form.image_url,
        purchase_price: Number(form.purchase_price),
        selling_price: Number(form.selling_price),
        quantity: form.id ? 0 : Number(form.quantity),
        min_stock_level: Number(form.min_stock_level),
        expiry_date: form.expiry_date ? new Date(`${form.expiry_date}T00:00:00`).toISOString() : null,
        batch_number: form.batch_number,
      };
      if (form.id) {
        const { quantity: _ignored, ...updates } = payload;
        void _ignored;
        await updateProduct(form.id, updates);
        toast.success("Product updated");
      } else {
        await createProduct(payload);
        toast.success("Product added");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget.id);
      toast.success("Product deleted");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const tableRows = useMemo(() => items, [items]);

  return (
    <PageShell>
      <PageHeader
        title={isFarmer ? "Available Products" : "Product Management"}
        subtitle={isFarmer ? "Browse products available across Krushi Kendras" : `${total} product(s) in your catalog`}
        actions={
          isFarmer ? null : (
            <button type="button" className="btn-green" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Product
            </button>
          )
        }
      />

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search name, brand, batch..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select className="input" value={`${sort}:${order}`} onChange={(e) => {
          const [nextSort, nextOrder] = e.target.value.split(":");
          setSort(nextSort);
          setOrder(nextOrder as "asc" | "desc");
        }}>
          <option value="created_at:desc">Newest first</option>
          <option value="created_at:asc">Oldest first</option>
          <option value="name:asc">Name A-Z</option>
          <option value="quantity:asc">Stock low to high</option>
          <option value="selling_price:desc">Price high to low</option>
          <option value="expiry_date:asc">Expiry soonest</option>
        </select>
        {!isFarmer ? (
          <div className="flex flex-wrap gap-2 lg:col-span-1">
            <button type="button" onClick={() => setLowOnly((v) => !v)} className={lowOnly ? "btn-primary flex-1" : "btn-outline flex-1"}>
              Low stock
            </button>
            <button type="button" onClick={() => setExpiringOnly((v) => !v)} className={expiringOnly ? "btn-primary flex-1" : "btn-outline flex-1"}>
              Expiring
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <LoadingState label="Loading products..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : tableRows.length === 0 ? (
        <EmptyState title="No products found" hint={isFarmer ? "Kendra owners have not listed products yet." : "Add your first product to start managing inventory."} />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[860px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Product</th>
                <th className="th">{isFarmer ? "Shop" : "Category / Brand"}</th>
                <th className="th">Price</th>
                <th className="th">Stock</th>
                <th className="th">Expiry</th>
                <th className="th">{isFarmer ? "" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableRows.map((product) => (
                <motion.tr key={product.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="transition hover:bg-brand-light/40">
                  <td className="td">
                    <div className="flex items-center gap-3">
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} className="h-9 w-9 rounded-lg object-cover" />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light text-sm font-bold text-brand">
                          {product.name.slice(0, 1)}
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-brand-text">{product.name}</p>
                        <p className="text-xs text-slate-400">{product.batch_number || "-"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="td">
                    {isFarmer ? (
                      product.shop?.name ?? "-"
                    ) : (
                      <>
                        <Badge tone="green">{product.category}</Badge>
                        <p className="mt-1 text-xs text-slate-400">{product.brand || "No brand"}</p>
                      </>
                    )}
                  </td>
                  <td className="td font-semibold text-brand-green">{money(product.selling_price)}</td>
                  <td className="td">
                    {product.quantity > 0 ? (
                      <Badge tone={product.low_stock ? "yellow" : "green"}>Qty {product.quantity}</Badge>
                    ) : (
                      <Badge tone="red">Out of stock</Badge>
                    )}
                  </td>
                  <td className="td">{product.expiry_date ? dateShort(product.expiry_date) : "-"}</td>
                  <td className="td">
                    {isFarmer ? null : (
                      <div className="flex items-center gap-1">
                        <button type="button" title="Show QR code" className="btn-ghost px-2" onClick={() => setQrProduct(product)}>
                          <QrCode className="h-4 w-4" />
                        </button>
                        <button type="button" title="Edit product" className="btn-ghost px-2" onClick={() => openEdit(product)}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" title="Delete product" className="btn-ghost px-2 text-red-500" onClick={() => setDeleteTarget(product)}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={form.id ? "Edit Product" : "Add Product"} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Product Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="label">Category</label>
            <input className="input" list="category-options" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required />
            <datalist id="category-options">
              {["Seeds", "Fertilizers", "Pesticides", "Tools", "Irrigation", "Feed", "Others"].map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label">Brand</label>
            <input className="input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
          </div>
          <div>
            <label className="label">Purchase Price (₹)</label>
            <input className="input" type="number" min={0} step="0.01" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Selling Price (₹)</label>
            <input className="input" type="number" min={0.01} step="0.01" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: Number(e.target.value) })} required />
          </div>
          {!form.id ? (
            <div>
              <label className="label">Opening Quantity</label>
              <input className="input" type="number" min={0} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
            </div>
          ) : (
            <div className="flex items-end text-xs text-slate-400">
              Stock quantity is managed through purchases and inventory adjustments.
            </div>
          )}
          <div>
            <label className="label">Minimum Stock Level</label>
            <input className="input" type="number" min={0} value={form.min_stock_level} onChange={(e) => setForm({ ...form, min_stock_level: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Expiry Date</label>
            <input className="input" type="date" value={form.expiry_date ?? ""} onChange={(e) => setForm({ ...form, expiry_date: e.target.value || null })} />
          </div>
          <div>
            <label className="label">Batch Number</label>
            <input className="input" value={form.batch_number} onChange={(e) => setForm({ ...form, batch_number: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Image URL</label>
            <input className="input" placeholder="https://..." value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <textarea className="input min-h-[72px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <FieldError message={formError ?? undefined} />
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-outline" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Saving..." : form.id ? "Save changes" : "Add product"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(qrProduct)} title={`QR Code - ${qrProduct?.name ?? ""}`} onClose={() => setQrProduct(null)}>
        {qrProduct ? (
          <div className="flex flex-col items-center gap-4">
            <img src={productQrUrl(qrProduct.id)} alt={`QR for ${qrProduct.name}`} className="rounded-xl border border-slate-100 p-2 shadow-card" />
            <p className="text-xs text-slate-500">Scan this label in-store to instantly open product details.</p>
            <button type="button" className="btn-outline" onClick={() => window.print()}>
              Print Label
            </button>
          </div>
        ) : null}
      </Modal>

      <Modal open={Boolean(deleteTarget)} title="Delete product?" onClose={() => setDeleteTarget(null)}>
        <p className="text-sm text-slate-600">
          Deleting <strong>{deleteTarget?.name}</strong> also removes its stock movement history. This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn-danger" onClick={() => void confirmDelete()}>
            Delete permanently
          </button>
        </div>
      </Modal>
    </PageShell>
  );
}
