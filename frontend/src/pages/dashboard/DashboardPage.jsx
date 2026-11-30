import { useMemo } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { FiActivity, FiBriefcase, FiRefreshCw, FiShield, FiUsers, FiUser } from "react-icons/fi";
import { Link } from "react-router-dom";
import { useGetDashboardOverviewQuery, useGetHealthQuery, useGetMeQuery } from "../../redux/api/hmsApi";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/FeedbackState";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";

export default function DashboardPage() {
  const {
    data: overviewResponse,
    isLoading,
    isFetching,
    error,
    refetch
  } = useGetDashboardOverviewQuery();
  const {
    data: healthResponse,
    isLoading: isHealthLoading,
    isError: healthError,
    refetch: refetchHealth
  } = useGetHealthQuery();
  const { data: userResponse } = useGetMeQuery();
  const overview = overviewResponse?.data;
  const metrics = overview?.metrics;
  const activity = useMemo(() => overview?.activity || [], [overview?.activity]);
  const user = userResponse?.data?.user;
  const roles = user?.role;
  const canManageUsers = roles?.isSystemAdmin ||
    roles?.permissions?.some((permission) => permission.module === "users" && permission.action === "read");
  const canManageRoles = roles?.isSystemAdmin ||
    roles?.permissions?.some((permission) => permission.module === "roles" && permission.action === "read");
  const apiStatus = isHealthLoading ? "Checking" : healthError ? "Unavailable" : "Operational";
  const userCount = (metrics?.activeUsers || 0) + (metrics?.inactiveUsers || 0);
  const canReadPatients = roles?.isSystemAdmin ||
    roles?.permissions?.some((permission) => permission.module === "patients" && permission.action === "read");
  const showPatientMetrics = canReadPatients && metrics?.registeredPatients != null;

  async function refreshDashboard() {
    await Promise.all([refetch(), refetchHealth()]);
  }

  return (
    <div className="dashboard-page">
      <PageHeader
        eyebrow={overview?.scope === "department" ? user?.departmentId?.name || "Department overview" : "Hospital overview"}
        title={`Welcome${user?.firstName ? `, ${user.firstName}` : ""}`}
        description="A live snapshot of account setup and system access activity."
        actions={
          <div className="dashboard-header-actions">
            <StatusBadge tone={healthError ? "danger" : isHealthLoading ? "warning" : "success"}>
              <span className="status-dot" />
              {apiStatus}
            </StatusBadge>
            <button
              className="btn btn-outline-secondary refresh-button"
              type="button"
              onClick={refreshDashboard}
              disabled={isFetching || isHealthLoading}
              aria-label="Refresh dashboard data"
            >
              <FiRefreshCw className={isFetching ? "spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {error && !overview ? (
        <ErrorState
          title={error.status === 403 ? "Dashboard access not granted" : "Dashboard data unavailable"}
          message={error.status === 403
            ? "Ask a hospital administrator to grant dashboard read permission."
            : "The dashboard could not retrieve current metrics."}
          onRetry={refreshDashboard}
        />
      ) : isLoading && !overview ? (
        <section className="dashboard-grid" aria-label="Loading dashboard metrics">
          {[1, 2, 3, 4].map((item) => <div className="metric-skeleton" key={item} />)}
        </section>
      ) : overview ? (
        <>
          <section className="dashboard-grid dashboard-metrics-grid" aria-label="Hospital account metrics">
            <StatCard
              label="Active accounts"
              value={metrics.activeUsers.toLocaleString()}
              icon={FiUsers}
              tone="blue"
              helper={`${userCount.toLocaleString()} total accounts`}
            />
            <StatCard
              label="Departments"
              value={metrics.departments.toLocaleString()}
              icon={FiBriefcase}
              tone="green"
              helper={overview.scope === "department" ? "Your assigned department" : "Active departments"}
            />
            {showPatientMetrics && (
              <StatCard
                label="Registered patients"
                value={(metrics.registeredPatients || 0).toLocaleString()}
                icon={FiUser}
                tone="orange"
                helper="Active patient records"
              />
            )}
            <StatCard
              label="Active roles"
              value={metrics.activeRoles.toLocaleString()}
              icon={FiShield}
              tone="purple"
              helper="Roles currently in use"
            />
            <StatCard
              label="Sign-in events today"
              value={metrics.authenticationEventsToday.toLocaleString()}
              icon={FiActivity}
              tone="purple"
              helper="Successful and failed attempts"
            />
          </section>

          <section className="content-card dashboard-chart-card">
            <div className="section-heading">
              <div>
                <h2>Account and access activity</h2>
                <p>Daily account creation and sign-in events · UTC</p>
              </div>
              <span className="text-muted small">Last 7 days</span>
            </div>
            {activity.every((day) => day.accountsCreated === 0 && day.successfulLogins === 0 && day.failedLogins === 0 && (!showPatientMetrics || day.patientsRegistered === 0)) ? (
              <EmptyState
                title="No activity recorded in this period"
                message="Account creation and sign-in activity will appear here as it is recorded."
              />
            ) : (
              <div className="activity-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={activity} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid stroke="#e9eef5" strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#718096", fontSize: 12 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#718096", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ borderRadius: 10, borderColor: "#e4e9f0" }}
                      labelStyle={{ color: "#26364a", fontWeight: 700 }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="accountsCreated" name="Accounts created" stroke="#1769aa" strokeWidth={3} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="successfulLogins" name="Successful sign-ins" stroke="#228b55" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="failedLogins" name="Failed sign-ins" stroke="#d45d5d" strokeWidth={2} dot={false} />
                    {showPatientMetrics && <Line type="monotone" dataKey="patientsRegistered" name="Patients registered" stroke="#7355c7" strokeWidth={2} dot={false} />}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="dashboard-bottom-grid">
            <article className="content-card system-card">
              <div className="section-heading">
                <div><h2>System status</h2><p>Live service check</p></div>
                <StatusBadge tone={healthError ? "danger" : isHealthLoading ? "warning" : "success"}>
                  {apiStatus}
                </StatusBadge>
              </div>
              <div className="system-service">
                <span className={`service-icon ${healthError ? "error" : "success"}`}><FiActivity /></span>
                <div>
                  <strong>{healthResponse?.data?.service || "HMS API"}</strong>
                  <small>{healthResponse?.data?.timestamp
                    ? `Checked ${new Date(healthResponse.data.timestamp).toLocaleTimeString()}`
                    : healthError ? "Health check could not complete" : "Waiting for health check"}</small>
                </div>
              </div>
            </article>

            <article className="content-card quick-links-card">
              <div className="section-heading">
                <div><h2>Administration</h2><p>Manage hospital access</p></div>
              </div>
              <div className="quick-links">
                {canManageUsers && <Link to="/settings/users">Manage user accounts <span aria-hidden="true">→</span></Link>}
                {canManageRoles && <Link to="/settings/roles">Manage roles and permissions <span aria-hidden="true">→</span></Link>}
                {!canManageUsers && !canManageRoles && (
                  <p className="text-muted mb-0">No administrative shortcuts are available for this account.</p>
                )}
              </div>
            </article>
          </section>

          <p className="dashboard-disclaimer">
            Clinical, appointment, billing, and bed metrics will appear when those modules are implemented and connected.
            No placeholder operational figures are shown.
          </p>
        </>
      ) : (
        <LoadingState label="Loading dashboard..." />
      )}
    </div>
  );
}
