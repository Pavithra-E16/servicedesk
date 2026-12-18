import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { notificationApi } from '../../services/notificationService';

import { logout, sessionExpired } from './authSlice';

export const refreshUnread = createAsyncThunk('notification/unread', () => notificationApi.unread({ size: 6 }));

const initialState = { unreadCount: 0, latest: [] };

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(refreshUnread.fulfilled, (_, a) => ({ unreadCount: a.payload.totalElements, latest: a.payload.content }))
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState);
  },
});
export default notificationSlice.reducer;
