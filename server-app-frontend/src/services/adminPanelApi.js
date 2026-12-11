import api from './apiClient';

/**
 * Common client for the Server App admin panel only.
 *
 * apiClient uses ADMIN_APP_URL, never SERVER_APP_URL. Keeping the route
 * namespace here prevents admin calls from accidentally going to the
 * general server API paths.
 */
// The Server App uses the mobile/admin API router. The admin_backend prefix is
// the web admin router and does not expose /auth/login or /auth/refresh-token.
export const ADMIN_PANEL_API_BASE = '/api1/appadmin';

export default api;
