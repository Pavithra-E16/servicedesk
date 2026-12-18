import { useNavigate } from 'react-router-dom';
import { toast } from '../../components/ToastNotification';
import { notificationApi } from '../../services/notificationService';
import { errorMessage } from '../../services/apiClient';
import { useAppDispatch } from '../../store';
import { reloadSession } from '../../store/slices/authSlice';
import { refreshUnread } from '../../store/slices/notificationSlice';

export function useOpenNotification() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  return async (n) => {
    try {
      if (!n.read) await notificationApi.markRead(n.id);
      void dispatch(refreshUnread());
      // Membership changes alter what this user may see.
      if (n.type.startsWith('PROJECT_')) await dispatch(reloadSession()).unwrap();
      if (n.projectId && n.ticketId) navigate(`/projects/${n.projectId}/tickets/${n.ticketId}`);
      else if (n.projectId) navigate(`/projects/${n.projectId}/dashboard`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
}
