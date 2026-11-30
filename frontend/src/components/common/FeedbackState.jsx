export function LoadingState({ label = "Loading..." }) {
  return (
    <div className="feedback-state" role="status" aria-live="polite">
      <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ title = "Unable to load data", message, onRetry }) {
  return (
    <div className="feedback-state feedback-error" role="alert">
      <div>
        <strong>{title}</strong>
        {message && <p>{message}</p>}
      </div>
      {onRetry && <button className="btn btn-sm btn-outline-primary" type="button" onClick={onRetry}>Retry</button>}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      {message && <p>{message}</p>}
    </div>
  );
}
