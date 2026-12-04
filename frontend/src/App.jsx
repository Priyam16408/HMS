import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import NotFoundPage from "./pages/NotFoundPage";
import RequireAuth from "./routes/RequireAuth";
import RequirePermission from "./routes/RequirePermission";
import { LoadingState } from "./components/common/FeedbackState";

const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));
const UsersPage = lazy(() => import("./pages/settings/UsersPage"));
const RolesPage = lazy(() => import("./pages/settings/RolesPage"));
const PatientsPage = lazy(() => import("./pages/patients/PatientsPage"));
const PatientProfilePage = lazy(() => import("./pages/patients/PatientProfilePage"));

export default function App() {
  return (
    <Suspense fallback={<main className="login-page"><LoadingState label="Loading page..." /></main>}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route element={<RequirePermission module="patients" action="read" />}>
              <Route path="/patients" element={<PatientsPage />} />
              <Route path="/patients/:patientId" element={<PatientProfilePage />} />
            </Route>
            <Route element={<RequirePermission module="users" action="read" />}>
              <Route path="/settings/users" element={<UsersPage />} />
            </Route>
            <Route element={<RequirePermission module="roles" action="read" />}>
              <Route path="/settings/roles" element={<RolesPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
