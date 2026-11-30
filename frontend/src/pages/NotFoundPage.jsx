import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="login-page">
      <section className="login-card text-center">
        <h1>404</h1>
        <p className="text-muted">The requested page could not be found.</p>
        <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
      </section>
    </main>
  );
}
