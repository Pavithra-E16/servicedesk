import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiClient } from '../services/apiClient';
import { tokenStore } from '../services/tokenStore';
import { abc, fakeApi, HttpError, me, orgi, page, renderApp, sessionRoutes, ticket } from './fakeApi';
const user = me([
  [orgi, 'BUSINESS_USER'],
  [abc, 'DEVELOPER'],
]);
const routes = () => ({ ...sessionRoutes(user, [orgi, abc]) });
describe('authentication', () => {
  it('redirects anonymous visitors to login, then returns them after signing in', async () => {
    const api = fakeApi(routes());
    renderApp('/profile', { signedIn: false });
    await userEvent.type(await screen.findByLabelText('UserName'), 'sam');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rd!');
    await userEvent.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(api.find('POST', '/auth/login')[0].body).toEqual({ username: 'sam', password: 'Passw0rd!' });
    expect(sessionStorage.getItem('sd.refreshToken')).toBe('refresh-1');
    expect(localStorage.getItem('sd.refreshToken')).toBeNull();
  });
  it('shows the backend message for rejected credentials', async () => {
    fakeApi({ ...routes(), 'POST /auth/login': () => new HttpError(401, 'Invalid username or password') });
    renderApp('/login', { signedIn: false });
    await userEvent.type(await screen.findByLabelText('UserName'), 'sam');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByText('Invalid username or password')).toBeInTheDocument();
    expect(tokenStore.refresh()).toBeNull();
  });
  it('logs out through the backend and clears the session', async () => {
    const api = fakeApi(routes());
    renderApp('/profile');
    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Logout' }));
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
    expect(api.find('POST', '/auth/logout')[0].body).toEqual({ refreshToken: 'refresh-2' });
    expect(tokenStore.refresh()).toBeNull();
  });
  it('does not send the next user back to the previous user ticket page', async () => {
    const developer = me([[orgi, 'DEVELOPER']]);
    const business = me([[orgi, 'BUSINESS_USER']]);
    let activeUser = developer;
    const api = fakeApi({
      ...sessionRoutes(developer, [orgi]),
      'GET /auth/me': () => activeUser,
      'POST /auth/login': () => {
        activeUser = business;
        return { accessToken: 'access-1', refreshToken: 'refresh-1', tokenType: 'Bearer', expiresInSeconds: 900 };
      },
      'GET /projects/1/tickets': () => page([ticket()]),
      'GET /notifications': () => page([]),
    });
    renderApp('/projects/1/tickets');
    expect(await screen.findByText('T3-ORGI-20261208')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Logout' }));
    await screen.findByLabelText('UserName');
    await userEvent.type(screen.getByLabelText('UserName'), 'business');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rd!');
    await userEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByRole('heading', { name: 'ORGI Platform dashboard' })).toBeInTheDocument();
    expect(screen.queryByText('T3-ORGI-20261208')).not.toBeInTheDocument();
    expect(api.find('POST', '/auth/logout')).toHaveLength(1);
  });
  it('refreshes once for several concurrent 401s and retries them', async () => {
    const api = fakeApi({
      ...routes(),
      'GET /notifications': (c) => (c.headers.Authorization === 'Bearer access-2' ? page([]) : new HttpError(401, 'expired')),
    });
    tokenStore.set('stale', 'refresh-1');
    await Promise.all([apiClient.get('/notifications'), apiClient.get('/notifications'), apiClient.get('/notifications')]);
    expect(api.find('POST', '/auth/refresh')).toHaveLength(1);
    expect(tokenStore.refresh()).toBe('refresh-2');
  });
  it('ends the session when the refresh token is rejected', async () => {
    fakeApi({ ...routes(), 'POST /auth/refresh': () => new HttpError(401, 'Invalid or expired refresh token') });
    renderApp('/profile');
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
    await waitFor(() => expect(tokenStore.refresh()).toBeNull());
  });
  it('sends X-Project-Id only on project requests, matching the URL', async () => {
    const api = fakeApi({ 'GET /projects/2/tickets': () => page([]), 'GET /projects': () => page([]) });
    await apiClient.get('/projects/2/tickets');
    await apiClient.get('/projects');
    expect(api.calls[0].headers['X-Project-Id']).toBe('2');
    expect(api.calls[1].headers['X-Project-Id']).toBeUndefined();
  });
});
