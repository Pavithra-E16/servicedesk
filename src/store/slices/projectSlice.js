import { createSlice } from '@reduxjs/toolkit';

import { login, logout, reloadSession, restoreSession, sessionExpired } from './authSlice';

const KEY = 'sd.projectId';

const empty = { items: [], selectedId: null };

/**
 * Keeps the project the user chose earlier. A lone project is selected automatically only for people with no
 * administration rights: an administrator starts on Administration and picks a project from the top bar.
 */
function apply(state, { me, projects: items }) {
  const saved = state.selectedId ?? Number(sessionStorage.getItem(KEY));
  const auto = items.length === 1 && (me.globalPermissions ?? []).length === 0;
  state.items = items;
  state.selectedId = items.some((p) => p.id === saved) ? saved : auto ? items[0].id : null;
}

const projectSlice = createSlice({
  name: 'project',
  initialState: empty,
  reducers: {
    selectProject(state, action) {
      if (!state.items.some((p) => p.id === action.payload)) return;
      state.selectedId = action.payload;
      sessionStorage.setItem(KEY, String(action.payload));
    },
  },
  extraReducers: (builder) => {
    const reset = () => {
      sessionStorage.removeItem(KEY);
      return empty;
    };
    builder
      .addCase(login.fulfilled, (s, a) => apply(s, a.payload))
      .addCase(reloadSession.fulfilled, (s, a) => apply(s, a.payload))
      .addCase(restoreSession.fulfilled, (s, a) => {
        if (a.payload) apply(s, a.payload);
      })
      .addCase(logout.fulfilled, reset)
      .addCase(sessionExpired, reset);
  },
});
export const { selectProject } = projectSlice.actions;
export default projectSlice.reducer;
