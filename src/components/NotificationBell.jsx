import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { refreshUnread } from '../store/slices/notificationSlice';
import { IconButton } from './Button';
import { SidebarIcon } from './SidebarIcon';

export function NotificationBell() {
  const { unreadCount } = useAppSelector((s) => s.notification);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    // The backend has no push channel, so poll.
    void dispatch(refreshUnread());
    const timer = setInterval(() => void dispatch(refreshUnread()), 60_000);
    return () => clearInterval(timer);
  }, [dispatch]);
  // Clicking the bell goes straight to the notifications page (the old pop-up list of the latest ones was removed).
  return (
    <IconButton label={`Notifications, ${unreadCount} unread`} symbol={<SidebarIcon name="bell" size={19} />} onClick={() => navigate('/notifications')}>
      {unreadCount > 0 && <span className="count-badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </IconButton>
  );
}
