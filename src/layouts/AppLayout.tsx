import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  ClipboardList,
  FileBarChart,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Package,
  Receipt,
  ScanLine,
  ShoppingCart,
  Store,
  Truck,
  UserCircle,
  Users,
  Users2,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  to: string;
  labelKey: string;
  icon: LucideIcon;
}

const ownerNav: NavItem[] = [
  { to: "/", labelKey: "dashboard", icon: LayoutDashboard },
  { to: "/products", labelKey: "products", icon: Package },
  { to: "/inventory", labelKey: "inventory", icon: ClipboardList },
  { to: "/purchases", labelKey: "purchases", icon: Truck },
  { to: "/sales", labelKey: "sales", icon: ShoppingCart },
  { to: "/expenses", labelKey: "expenses", icon: Wallet },
  { to: "/suppliers", labelKey: "suppliers", icon: Store },
  { to: "/customers", labelKey: "customers", icon: Users2 },
  { to: "/reports", labelKey: "reports", icon: FileBarChart },
  { to: "/assistant", labelKey: "assistant", icon: Bot },
  { to: "/scan", labelKey: "scanQr", icon: ScanLine },
  { to: "/users", labelKey: "users", icon: Users },
  { to: "/audit-logs", labelKey: "auditLogs", icon: Receipt },
  { to: "/profile", labelKey: "profile", icon: UserCircle },
];

const farmerNav: NavItem[] = [
  { to: "/farmer", labelKey: "dashboard", icon: LayoutDashboard },
  { to: "/farmer/products", labelKey: "availableProducts", icon: Package },
  { to: "/farmer/scan", labelKey: "scanQr", icon: ScanLine },
  { to: "/farmer/profile", labelKey: "profile", icon: UserCircle },
];

export default function AppLayout({ role }: { role: "owner" | "farmer" }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const nav = role === "owner" ? ownerNav : farmerNav;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const sidebar = (
    <div className="flex h-full flex-col gap-2 overflow-y-auto bg-brand px-4 py-5 text-white">
      <div className="mb-4 flex items-center gap-2.5 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-green shadow-glow">
          <Leaf className="h-6 w-6 text-white" />
        </div>
        <div>
          <p className="text-lg font-extrabold leading-none">{t("appName")}</p>
          <p className="mt-1 text-[11px] text-brand-light/90">{role === "owner" ? t("owner") : t("farmer")}</p>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/" || item.to === "/farmer"}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive ? "bg-brand-green text-white shadow-glow" : "text-brand-light/80 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            <span>{t(item.labelKey)}</span>
          </NavLink>
        ))}
      </nav>
      <button type="button" onClick={handleLogout} className="mt-2 flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500/80">
        <LogOut className="h-5 w-5" />
        {t("logout")}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-brand-bg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      <AnimatePresence>
        {open ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "tween", duration: 0.22 }}
              className="fixed inset-y-0 left-0 z-50 w-64 lg:hidden"
            >
              {sidebar}
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button type="button" className="btn-ghost px-2 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <p className="hidden text-sm font-semibold text-slate-500 sm:block">
              {role === "owner" ? user?.shop?.name || "Krushi Kendra" : `${t("farmer")} - ${user?.full_name ?? ""}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex overflow-hidden rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-3 py-1.5 ${lang === "en" ? "bg-brand text-white" : "bg-white text-slate-500"}`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("mr")}
                className={`px-3 py-1.5 ${lang === "mr" ? "bg-brand text-white" : "bg-white text-slate-500"}`}
              >
                मराठी
              </button>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-brand-light/60 px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                {(user?.full_name ?? "U").slice(0, 1).toUpperCase()}
              </div>
              <span className="hidden max-w-[140px] truncate text-xs font-semibold text-brand sm:block">
                {user?.full_name}
              </span>
            </div>
          </div>
        </header>
        <main className="min-h-[calc(100vh-57px)]">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
