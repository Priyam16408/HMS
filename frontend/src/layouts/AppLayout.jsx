import { Outlet, Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiMenu, FiGrid, FiUsers, FiActivity, FiUser } from "react-icons/fi";
import { toggleSidebar } from "../redux/slices/appSlice";
import { useGetMeQuery, useLogoutMutation } from "../redux/api/hmsApi";
import { toast } from "react-toastify";

export default function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const collapsed = useSelector((state) => state.app.sidebarCollapsed);
  const { data } = useGetMeQuery();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const user = data?.data?.user;

  async function handleLogout() {
    try {
      await logout().unwrap();
      navigate("/login", { replace: true });
    } catch {
      toast.error("Unable to sign out. Please try again.");
    }
  }

  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${collapsed ? "collapsed" : ""}`}>
        <Link className="brand" to="/dashboard">
          <FiActivity />
          {!collapsed && <span>HMS</span>}
        </Link>
        <nav>
          <Link to="/dashboard"><FiGrid /><span>Dashboard</span></Link>
          {user?.role?.isSystemAdmin || user?.role?.permissions?.some((permission) => permission.module === "patients" && permission.action === "read")
            ? <Link to="/patients"><FiUser /><span>Patients</span></Link>
            : null}
          {user?.role?.isSystemAdmin || user?.role?.permissions?.some((permission) => permission.module === "users" && permission.action === "read")
            ? <Link to="/settings/users"><FiUsers /><span>Users</span></Link>
            : null}
          {user?.role?.isSystemAdmin || user?.role?.permissions?.some((permission) => permission.module === "roles" && permission.action === "read")
            ? <Link to="/settings/roles"><FiActivity /><span>Roles &amp; permissions</span></Link>
            : null}
        </nav>
      </aside>
      <div className="app-content">
        <header className="app-header">
          <button
            className="icon-button"
            type="button"
            aria-label="Toggle sidebar"
            onClick={() => dispatch(toggleSidebar())}
          >
            <FiMenu />
          </button>
          <div className="header-profile">
            <span className="avatar">{user?.firstName?.[0] || "U"}</span>
            <span>{user ? `${user.firstName} ${user.lastName}` : "User"}</span>
            <button className="btn btn-outline-secondary btn-sm ms-2" onClick={handleLogout} disabled={isLoggingOut}>
              {isLoggingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}
