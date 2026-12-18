import { useState } from 'react';
import { Chip } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { SidebarIcon } from '../../components/SidebarIcon';
import { ServerTable } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { Tabs } from '../../components/Tabs';
import { toast } from '../../components/ToastNotification';
import { errorMessage } from '../../services/apiClient';
import { notificationApi } from '../../services/notificationService';
import { useAppDispatch, useAppSelector } from '../../store';
import { refreshUnread } from '../../store/slices/notificationSlice';
import { formatDateTime, label } from '../../utils/format';
import { useOpenNotification } from './useOpenNotification';

export function NotificationsPage() {
  const [tab, setTab] = useState('all');
  const [version, setVersion] = useState(0);
  const unreadCount = useAppSelector((s) => s.notification.unreadCount);
  const dispatch = useAppDispatch();
  const open = useOpenNotification();
  const act = async (action) => {
    try {
      await action();
      setVersion((v) => v + 1);
      void dispatch(refreshUnread());
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <>
      <PageHeader title="Notifications" actions={<Button icon="✓" onClick={() => act(notificationApi.markAllRead)}>Mark all as read</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[['all', 'All'], ['unread', `Unread (${unreadCount})`]]} />
      <ServerTable queryKey={`${tab}-${version}`} exportName="Notifications" emptyMessage="No notifications"
        load={(q) => (tab === 'all' ? notificationApi.list(q) : notificationApi.unread(q))}
        onRowClick={(n) => void open(n)}
        columns={[
          { field: 'type', headerName: 'Type', width: 210, valueFormatter: (v) => label(v) },
          { field: 'message', headerName: 'Message', minWidth: 260 },
          { field: 'createdDate', headerName: 'Received', width: 180, sortable: true, valueFormatter: (v) => formatDateTime(v) },
          { field: 'actions', headerName: 'State', renderCell: ({ row }) => row.read ? <Chip>Read</Chip>
            : <IconButton label="Mark as read" symbol={<SidebarIcon name="check" size={16} />} onClick={() => void act(() => notificationApi.markRead(row.id))} /> },
        ]} />
    </>
  );
}
