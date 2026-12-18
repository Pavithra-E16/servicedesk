import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authApi } from '../../services/authService';
import { projectApi } from '../../services/projectService';
import { errorMessage, refreshSession } from '../../services/apiClient';
import { tokenStore } from '../../services/tokenStore';

/** The projects the backend lets this user see, restricted to active ones (inactive projects reject all calls). */
async function loadSession() {
  const me = await authApi.me();
  const projects = [];
  for (let page = 0; ; page++) {
    const result = await projectApi.search({ page, size: 100, sort: 'name,asc' });
    projects.push(...result.content);
    if (page + 1 >= result.totalPages) break;
  }
  return { me, projects: projects.filter((x) => x.status === 'ACTIVE') };
}

export const login = createAsyncThunk('auth/login', async (c, { rejectWithValue }) => {
  try {
    const tokens = await authApi.login(c.username, c.password);
    tokenStore.set(tokens.accessToken, tokens.refreshToken);
    return await loadSession();
  } catch (error) {
    tokenStore.clear();
    return rejectWithValue(errorMessage(error));
  }
});

export const restoreSession = createAsyncThunk('auth/restore', async () => {
  if (!tokenStore.refresh()) return null;
  await refreshSession();
  return loadSession();
});

export const reloadSession = createAsyncThunk('auth/reload', loadSession);

export const logout = createAsyncThunk('auth/logout', async () => {
  const refreshToken = tokenStore.refresh();
  try {
    if (refreshToken) await authApi.logout(refreshToken);
  } catch {
    // The local session is cleared even if the server cannot be reached.
  } finally {
    tokenStore.clear();
  }
});

const initialState = { status: 'restoring', me: null };

const authSlice = createSlice({
  name: 'auth',
  initialState: initialState,
  reducers: {
    sessionExpired: () => ({ status: 'anonymous', me: null }),
  },
  extraReducers: (builder) => {
    const signedIn = (state, me) => {
      state.status = 'authenticated';
      state.me = me;
    };
    const signedOut = (state) => {
      state.status = 'anonymous';
      state.me = null;
    };
    builder
      .addCase(login.fulfilled, (s, a) => signedIn(s, a.payload.me))
      .addCase(reloadSession.fulfilled, (s, a) => signedIn(s, a.payload.me))
      .addCase(restoreSession.fulfilled, (s, a) => (a.payload ? signedIn(s, a.payload.me) : signedOut(s)))
      .addCase(restoreSession.rejected, signedOut)
      .addCase(logout.fulfilled, signedOut);
  },
});
export const { sessionExpired } = authSlice.actions;
export default authSlice.reducer;
