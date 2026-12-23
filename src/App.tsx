import type { ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ForgotPasswordPage } from "./react-app/pages/ForgotPasswordPage";
import { LoginPage } from "./react-app/pages/LoginPage";
import { NotFoundPage } from "./react-app/pages/NotFoundPage";
import { PortalDashboardPage } from "./react-app/pages/PortalDashboardPage";
import { ResetPasswordPage } from "./react-app/pages/ResetPasswordPage";
import { AdminClientsPage } from "./react-app/pages/admin/AdminClientsPage";
import { AdminContractsPage } from "./react-app/pages/admin/AdminContractsPage";
import { AdminDashboardPage } from "./react-app/pages/admin/AdminDashboardPage";
import { AdminEmployeesPage } from "./react-app/pages/admin/AdminEmployeesPage";
import { AdminInvoicesPage } from "./react-app/pages/admin/AdminInvoicesPage";
import { AdminNewClientPage } from "./react-app/pages/admin/AdminNewClientPage";
import { AdminProjectsPage } from "./react-app/pages/admin/AdminProjectsPage";

function RequireAdmin({ children }: { children: ReactNode }) {
  const isAdmin = Boolean(sessionStorage.getItem("nexora_admin_session"));
  if (!isAdmin) {
    return <NotFoundPage />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage mode="client" />} />
        <Route path="/login" element={<LoginPage mode="client" />} />
        <Route path="/employee" element={<LoginPage mode="employee" />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/portal" element={<PortalDashboardPage />} />

        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminDashboardPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/clients"
          element={
            <RequireAdmin>
              <AdminClientsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/clients/new"
          element={
            <RequireAdmin>
              <AdminNewClientPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/employees"
          element={
            <RequireAdmin>
              <AdminEmployeesPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/projects"
          element={
            <RequireAdmin>
              <AdminProjectsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/contracts"
          element={
            <RequireAdmin>
              <AdminContractsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/invoices"
          element={
            <RequireAdmin>
              <AdminInvoicesPage />
            </RequireAdmin>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
