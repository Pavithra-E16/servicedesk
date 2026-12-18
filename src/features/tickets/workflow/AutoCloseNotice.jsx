import { useEffect, useState } from 'react';
import { Alert } from '../../../components/States';
import { formatDateTime } from '../../../utils/format';

/** Informational only. It never changes which actions are available; the backend closes tickets. */
export function AutoCloseNotice({ autoCloseDate }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const minutes = Math.floor((new Date(autoCloseDate).getTime() - now) / 60_000);
  return (
    <Alert>
      Auto-closes {formatDateTime(autoCloseDate)}
      {minutes > 0 ? ` — about ${Math.floor(minutes / 60)}h ${minutes % 60}m left to reopen.` : ' — the reopen window has passed; closure is pending.'}
    </Alert>
  );
}
