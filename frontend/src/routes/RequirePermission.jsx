import { Navigate, Outlet } from "react-router-dom";
import { useGetMeQuery } from "../redux/api/hmsApi";

export default function RequirePermission({ module, action }) {
  const { data } = useGetMeQuery();
  const role = data?.data?.user?.role;
  const allowed =
    role?.isSystemAdmin ||
    role?.permissions?.some((permission) => permission.module === module && permission.action === action);

  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
