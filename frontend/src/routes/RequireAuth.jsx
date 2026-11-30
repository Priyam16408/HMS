import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useGetMeQuery } from "../redux/api/hmsApi";

export default function RequireAuth() {
  const location = useLocation();
  const { data, error, isLoading, isFetching, refetch } = useGetMeQuery();

  if (isLoading || isFetching) {
    return <main className="login-page"><p className="text-muted">Checking your session...</p></main>;
  }
  if (error && error.status !== 401) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="alert alert-danger" role="alert">Unable to verify your session.</div>
          <button type="button" className="btn btn-primary" onClick={refetch}>Retry</button>
        </section>
      </main>
    );
  }
  if (error?.status === 401 || !data?.data?.user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
