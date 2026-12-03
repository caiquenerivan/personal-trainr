const TOKEN_KEY = 'personaltrainr.token';
const USER_KEY = 'personaltrainr.user';

export const SESSION_EXPIRED_PARAM = 'sessao';

// Momento (ms) em que o JWT expira, lido do payload; null se não der para ler.
function tokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(window.atob(payload));
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

// Token salvo e ainda válido; um token vencido é tratado como ausente.
export function getValidToken(): string | null {
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  const expiry = tokenExpiry(token);
  return expiry !== null && expiry <= Date.now() ? null : token;
}

// Para onde mandar quem não tem sessão: com o aviso, se havia um token vencido.
export function loginPath(): string {
  const expired = !!window.localStorage.getItem(TOKEN_KEY) && !getValidToken();
  return expired ? `/login?${SESSION_EXPIRED_PARAM}=expirada` : '/login';
}

// Encerra a sessão vencida e volta ao login. Os dados locais do usuário
// (progresso do treino etc.) ficam: são da mesma conta que vai entrar de novo.
export function expireSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  if (window.location.pathname !== '/login') {
    window.location.replace(`/login?${SESSION_EXPIRED_PARAM}=expirada`);
  }
}

// Desloga sozinho no instante em que o token vence, com a página aberta.
export function watchSessionExpiry(): () => void {
  const token = window.localStorage.getItem(TOKEN_KEY);
  const expiry = token ? tokenExpiry(token) : null;
  if (expiry === null) return () => {};
  // setTimeout não aceita atrasos acima de ~24,8 dias
  const timer = window.setTimeout(expireSession, Math.min(Math.max(expiry - Date.now(), 0), 2 ** 31 - 1));
  return () => window.clearTimeout(timer);
}
