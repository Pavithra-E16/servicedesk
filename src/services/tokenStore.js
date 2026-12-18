// The backend returns the refresh token in the JSON body (no HttpOnly cookie support).
// The access token is kept in memory only; the refresh token goes to sessionStorage so a page
// reload can restore the session. It is never written to localStorage.
const KEY = 'sd.refreshToken';
let accessToken = null;

export const tokenStore = {
  access: () => accessToken,
  refresh: () => sessionStorage.getItem(KEY),
  set(access, refresh) {
    accessToken = access;
    sessionStorage.setItem(KEY, refresh);
  },
  clear() {
    accessToken = null;
    sessionStorage.removeItem(KEY);
  },
};
