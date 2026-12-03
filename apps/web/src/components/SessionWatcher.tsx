import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { watchSessionExpiry } from '../utils/session';

// Reagenda a cada navegação para pegar o token novo depois do login.
export function SessionWatcher() {
  const { pathname } = useLocation();
  useEffect(() => watchSessionExpiry(), [pathname]);
  return null;
}
