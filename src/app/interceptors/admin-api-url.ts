const LOCAL_API_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isProtectedAdminApiUrl(
  requestUrl: string,
  apiBaseUrl: string,
  pageUrl: string,
  baseUri: string,
  production: boolean,
): boolean {
  try {
    const api = new URL(apiBaseUrl || '/', pageUrl);
    const target = new URL(requestUrl, baseUri);
    const secureProtocol = api.protocol === 'https:'
      || (!production && api.protocol === 'http:' && LOCAL_API_HOSTS.has(api.hostname));

    if (!secureProtocol || api.username || api.password
        || target.origin !== api.origin || target.username || target.password) {
      return false;
    }

    const adminPath = api.pathname.replace(/\/+$/, '') + '/api/admin/';
    return target.pathname.startsWith(adminPath);
  } catch {
    return false;
  }
}
