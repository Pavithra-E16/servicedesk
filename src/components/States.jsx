import { Button } from './Button';

export const Alert = ({ type = 'info', action, children }) => (
  <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : undefined}>
    <span>{children}</span>
    {action}
  </div>
);

export const LoadingState = () => (
  <div className="stack" role="status" aria-label="Loading">
    <div className="skeleton" style={{ height: 44 }} />
    <div className="skeleton" style={{ height: 160 }} />
    <div className="skeleton" style={{ height: 44 }} />
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <Alert type="error" action={onRetry && <Button variant="link" onClick={onRetry}>Retry</Button>}>
    {message}
  </Alert>
);

export const EmptyState = ({ message }) => (
  <div className="empty">
    <span aria-hidden="true">▭</span>
    <p>{message}</p>
  </div>
);

export function Loadable({ state, children }) {
  if (state.error) return <ErrorState message={state.error} onRetry={state.reload} />;
  if (state.data === null) return <LoadingState />;
  return <>{children(state.data)}</>;
}
