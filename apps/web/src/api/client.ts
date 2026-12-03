import axios from 'axios';
import { expireSession, getValidToken } from '../utils/session';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('personaltrainr.token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (!(config.data instanceof FormData)) {
    config.headers['Content-Type'] = 'application/json';
  }

  return config;
});

// Token vencido ou rejeitado pelo gateway: desloga e volta ao login. Outros
// 401 (senha atual errada, código 2FA inválido) não encerram a sessão.
api.interceptors.response.use(undefined, (error) => {
  const sentToken = !!error.config?.headers?.Authorization;
  const message = String(error.response?.data?.message ?? '');
  if (error.response?.status === 401 && sentToken && (message.startsWith('Unauthorized') || !getValidToken())) {
    expireSession();
  }
  return Promise.reject(error);
});
