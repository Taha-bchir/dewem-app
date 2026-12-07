const DEFAULT_API_BASE_URL = 'http://localhost:3001';

export function getApiBaseUrl() {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  return (configuredBaseUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

export function getApiUrl(path: string) {
  return new URL(path.replace(/^\/+/, ''), `${getApiBaseUrl()}/`).toString();
}
