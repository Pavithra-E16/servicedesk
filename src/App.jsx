import { useEffect } from 'react';
import { ToastContainer } from './components/ToastNotification';
import { AppRoutes } from './routes/AppRoutes';
import { useAppDispatch } from './store';
import { restoreSession } from './store/slices/authSlice';
import { AppTheme } from './theme';

export function App() {
  const dispatch = useAppDispatch();
  useEffect(() => { void dispatch(restoreSession()); }, [dispatch]);
  return (
    <AppTheme>
      <AppRoutes />
      <ToastContainer />
    </AppTheme>
  );
}
