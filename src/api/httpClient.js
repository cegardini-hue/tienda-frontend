import axios from 'axios';

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

let refreshPromise;

export function clearStoredSession() {
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('tokenType');
  sessionStorage.removeItem('expiresAt');
  sessionStorage.removeItem('usuarioSesion');
}

function isAuthEndpoint(url = '') {
  return /\/auth\/(login|register|refresh|logout)\/?$/.test(url);
}

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = httpClient.post('/v1/auth/refresh')
      .then(({ data }) => {
        const { accessToken, tokenType = 'Bearer', expiresIn, user } = data;
        if (!accessToken || !Number.isFinite(Number(expiresIn)) || Number(expiresIn) <= 0 || !user) {
          throw new Error('La respuesta de renovación no contiene una sesión válida.');
        }

        sessionStorage.setItem('accessToken', accessToken);
        sessionStorage.setItem('tokenType', tokenType);
        sessionStorage.setItem('expiresAt', String(Date.now() + Number(expiresIn) * 1000));
        sessionStorage.setItem('usuarioSesion', JSON.stringify(user));
        window.dispatchEvent(new Event('auth:session-refreshed'));
        return accessToken;
      })
      .catch((error) => {
        if (error.response?.status === 401) {
          clearStoredSession();
          window.dispatchEvent(new Event('auth:session-expired'));
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

httpClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('accessToken');

  if (token && !isAuthEndpoint(config.url)) {
    config.headers.Authorization = `${sessionStorage.getItem('tokenType') || 'Bearer'} ${token}`;
  }

  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (error.response?.status !== 401 || !request || request._retry || isAuthEndpoint(request.url)) {
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      const accessToken = await refreshAccessToken();
      request.headers.Authorization = `${sessionStorage.getItem('tokenType') || 'Bearer'} ${accessToken}`;
      return httpClient(request);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);
