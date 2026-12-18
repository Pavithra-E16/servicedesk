import { Button } from '../components/Button';

const Status = ({ symbol, title, message }) => (
  <div className="empty">
    <span aria-hidden="true">{symbol}</span>
    <h1>{title}</h1>
    <p>{message}</p>
    <Button variant="primary" to="/">Go to home</Button>
  </div>
);

export const AccessDeniedPage = ({ message = 'You do not have permission to view this page.' }) => (
  <Status symbol="⊘" title="Access denied" message={message} />
);
export const NotFoundPage = () => <Status symbol="?" title="Page not found" message="The page you asked for does not exist." />;
