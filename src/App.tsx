import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { GuestRoute, ProtectedRoute } from "@/components/ProtectedRoute";
import AppLayout from "@/layouts/AppLayout";
import AssistantPage from "@/pages/AssistantPage";
import AuditPage from "@/pages/AuditPage";
import DashboardPage from "@/pages/DashboardPage";
import ExpensesPage from "@/pages/ExpensesPage";
import { FarmerDashboardPage, FarmerProductDetailPage, FarmerProductsPage } from "@/pages/FarmerPages";
import InventoryPage from "@/pages/InventoryPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import { CustomersPage, SuppliersPage } from "@/pages/PartnersPage";
import ProductsPage from "@/pages/ProductsPage";
import ProfilePage from "@/pages/ProfilePage";
import PurchasesPage from "@/pages/PurchasesPage";
import RegisterPage from "@/pages/RegisterPage";
import ReportsPage from "@/pages/ReportsPage";
import SalesPage from "@/pages/SalesPage";
import ScanPage from "@/pages/ScanPage";
import UsersPage from "@/pages/UsersPage";

function FarmerProductDetailRoute() {
  const { productId } = useParams<{ productId: string }>();
  return <FarmerProductDetailPage productId={productId ?? ""} />;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        }
      />

      {/* Owner workspace */}
      <Route element={<ProtectedRoute roles={["owner"]} />}>
        <Route element={<AppLayout role="owner" />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/purchases" element={<PurchasesPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/audit-logs" element={<AuditPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Farmer workspace (view-only) */}
      <Route element={<ProtectedRoute roles={["farmer"]} />}>
        <Route element={<AppLayout role="farmer" />}>
          <Route path="/farmer" element={<FarmerDashboardPage />} />
          <Route path="/farmer/products" element={<FarmerProductsPage />} />
          <Route path="/farmer/products/:productId" element={<FarmerProductDetailRoute />} />
          <Route path="/farmer/scan" element={<ScanPage />} />
          <Route path="/farmer/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
