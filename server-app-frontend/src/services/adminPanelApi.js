import api from './apiClient';

/**
 * Common client for the Server App admin panel only.
 *
 * apiClient uses ADMIN_APP_URL, never SERVER_APP_URL. Keeping the route
 * namespace here prevents admin calls from accidentally going to the
 * general server API paths.
 */
export const ADMIN_PANEL_API_BASE = '/api/appadmin';

export default api;
