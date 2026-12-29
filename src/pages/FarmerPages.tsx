import { motion } from "framer-motion";
import { Leaf, PackageSearch, Search, Sprout, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, PageShell, SectionCard, StatCard } from "@/components/ui";
import { useI18n } from "@/contexts/I18nContext";
import { useDebounce } from "@/hooks/useDebounce";
import { fetchFarmerDashboard } from "@/services/analytics";
import { apiErrorMessage } from "@/services/api";
import { fetchProduct, fetchProductCategories, fetchProducts } from "@/services/resources";
import { dateShort, money } from "@/utils/format";
import type { FarmerDashboard, Product } from "@/types";

export function FarmerDashboardPage() {
  const { t } = useI18n();
  const [data, setData] = useState<FarmerDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFarmerDashboard()
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading products..." />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <EmptyState title="Dashboard unavailable" />;

  return (
    <PageShell>
      <PageHeader title={`Namaste, ${data.user.full_name}`} subtitle={t("tagline")} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title={t("availableProducts")} value={data.stats.total_products} icon={Sprout} />
        <StatCard title="Partner Kendras" value={data.stats.total_shops} icon={Store} tone="blue" />
        <StatCard title={t("category")} value={data.stats.total_categories} icon={Leaf} tone="yellow" />
      </div>

      <SectionCard
        title="Recently Listed Products"
        actions={
          <Link to="/farmer/products" className="text-xs font-semibold text-brand-green hover:underline">
            {t("viewAll")}
          </Link>
        }
      >
        {data.recent_products.length === 0 ? (
          <EmptyState title="No products listed yet" hint="Kendra owners will appear here once they add products." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.recent_products.map((product) => (
              <Link key={product.id} to={`/farmer/products/${product.id}`} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
                <p className="text-sm font-bold text-brand">{product.name}</p>
                <p className="mt-1 text-xs text-slate-400">{product.shop?.name ?? product.category}</p>
                <p className="mt-2 text-sm font-extrabold text-brand-green">{money(product.selling_price)}</p>
                <Badge tone="green">{t("inStock")}</Badge>
              </Link>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Product Categories">
        <div className="flex flex-wrap gap-2">
          {data.categories.length === 0 ? (
            <p className="text-sm text-slate-400">No categories yet.</p>
          ) : (
            data.categories.map((category) => (
              <Badge key={category} tone="green">{category}</Badge>
            ))
          )}
        </div>
      </SectionCard>
    </PageShell>
  );
}

export function FarmerProductsPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const debounced = useDebounce(search);

  useEffect(() => {
    setLoading(true);
    fetchProducts({ search: debounced || undefined, category: category || undefined, limit: 200, sort: "name", order: "asc" })
      .then((data) => setItems(data.items))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [debounced, category]);

  useEffect(() => {
    fetchProductCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  return (
    <PageShell>
      <PageHeader title={t("availableProducts")} subtitle="Live stock availability from Krushi Kendras" />

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder={`${t("search")} seeds, fertilizers, tools...`} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading products..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setSearch(search)} />
      ) : items.length === 0 ? (
        <EmptyState title="No products available right now" hint="Check back soon - Kendras update stock regularly." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((product) => (
            <motion.div key={product.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }} className="card overflow-hidden">
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} className="h-36 w-full object-cover" />
              ) : (
                <div className="flex h-36 items-center justify-center bg-gradient-to-br from-brand-light to-white text-4xl font-extrabold text-brand">
                  {product.name.slice(0, 1)}
                </div>
              )}
              <div className="space-y-2 p-4">
                <p className="text-sm font-bold text-brand">{product.name}</p>
                <p className="text-xs text-slate-400">{product.category} · {product.shop?.name ?? "Krushi Kendra"}</p>
                <p className="text-lg font-extrabold text-brand-green">{money(product.selling_price)}</p>
                <Badge tone="green">{t("inStock")}: {product.quantity}</Badge>
                <Link to={`/farmer/products/${product.id}`} className="btn-outline w-full">
                  View details
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </PageShell>
  );
}

export function FarmerProductDetailPage({ productId }: { productId: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProduct(productId)
      .then((data) => setProduct(data))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [productId]);

  if (loading) return <LoadingState label="Loading product..." />;
  if (error) return <ErrorState message={error} />;
  if (!product) return <EmptyState title="Product not found" />;

  return (
    <PageShell>
      <PageHeader title={product.name} subtitle={`${product.shop?.name ?? "Krushi Kendra"}${product.shop?.city ? `, ${product.shop.city}` : ""}`} />

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} className="h-64 w-full rounded-2xl object-cover shadow-card" />
        ) : (
          <div className="flex h-64 items-center justify-center rounded-2xl bg-brand-light text-5xl font-extrabold text-brand">
            {product.name.slice(0, 1)}
          </div>
        )}
        <div className="card space-y-3 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="green">{product.category}</Badge>
            {product.quantity > 0 ? <Badge tone="green">In stock: {product.quantity}</Badge> : <Badge tone="red">Out of stock</Badge>}
          </div>
          <p className="text-3xl font-extrabold text-brand-green">{money(product.selling_price)}</p>
          {product.brand ? <p className="text-sm text-slate-500">Brand: {product.brand}</p> : null}
          {product.description ? <p className="text-sm leading-relaxed text-slate-600">{product.description}</p> : null}
          <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
            <p className="flex items-center gap-1.5"><PackageSearch className="h-3.5 w-3.5" /> Batch: {product.batch_number || "-"}</p>
            <p className="flex items-center gap-1.5"><Sprout className="h-3.5 w-3.5" /> Expiry: {dateShort(product.expiry_date)}</p>
          </div>
          <p className="text-xs text-slate-400">Visit the Kendra to purchase - price and availability are updated live by the owner.</p>
        </div>
      </div>
    </PageShell>
  );
}
