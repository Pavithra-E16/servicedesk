// Remembers list filters while navigating. Filters are tied to one project and dropped when another
// project is selected or the session ends, so a value such as a developer id cannot carry over.
import { createSlice } from '@reduxjs/toolkit';

import { logout, sessionExpired } from './authSlice';
import { selectProject } from './projectSlice';

const initialState = { filters: {}, projectId: null };

const ticketSlice = createSlice({
  name: 'ticket',
  initialState,
  reducers: {
    setFilter(state, a) {
      if (state.projectId !== a.payload.projectId) { state.filters = {}; state.application = undefined; }
      state.projectId = a.payload.projectId;
      state.filters[a.payload.view] = a.payload.filter;
    },
    setApplication(state, a) {
      const { projectId, type, name } = a.payload;
      if (state.projectId !== projectId) state.filters = {};
      state.projectId = projectId;
      state.application = { type, name };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(selectProject, (state, a) => (state.projectId === a.payload ? state : initialState))
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState);
  },
});
export const { setFilter, setApplication } = ticketSlice.actions;
export default ticketSlice.reducer;
