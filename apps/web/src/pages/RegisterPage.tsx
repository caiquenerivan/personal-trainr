import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { register } from '../api/auth';

const UF_OPTIONS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export function RegisterPage() {
  const navigate = useNavigate();
  const [inviteUsername, setInviteUsername] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'TRAINER' | 'ALUNO'>('ALUNO');
  const [cref, setCref] = useState('');
  const [crefState, setCrefState] = useState('');
  const [crefCity, setCrefCity] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('@ptrainr:invite');
    if (stored) setInviteUsername(stored);
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('As senhas não conferem.');
      return;
    }

    if (role === 'TRAINER' && (!cref || !crefState || !crefCity)) {
      setError('Preencha o registro CREF, UF e cidade para continuar.');
      return;
    }

    if (!acceptedTerms) {
      setError('Você precisa aceitar os Termos de Uso e a Política de Privacidade para continuar.');
      return;
    }

    setLoading(true);

    try {
      await register({
        name,
        email,
        password,
        role,
        username: username || undefined,
        ...(role === 'TRAINER' ? { cref, crefState, crefCity } : {}),
      });

      // O convite pendente (se houver) continua em localStorage['@ptrainr:invite']
      // e é resolvido no primeiro login bem-sucedido (LoginScreen.tsx), já que
      // agora o login só funciona depois da confirmação de e-mail.
      navigate('/verifique-seu-email', { state: { email }, replace: true });
    } catch (err: unknown) {
      const msg =
        err instanceof AxiosError
          ? String(err.response?.data?.message ?? '')
          : '';
      setError(msg || 'Erro ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-base px-5 font-body">
      <div className="w-full max-w-md">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-card p-8"
        >
          <Link
            to="/"
            className="inline-block text-xs uppercase text-accent transition hover:opacity-80"
          >
            &larr; Voltar para Home
          </Link>

          {inviteUsername && (
            <p className="mt-4 rounded-lg border border-accent/30 bg-accent/10 px-4 py-3 text-center text-xs text-accent">
              Você está se cadastrando a convite de <span className="font-bold">@{inviteUsername}</span>
            </p>
          )}

          <h1 className="mt-6 font-title text-3xl uppercase tracking-wider text-text-primary">
            Criar Conta
          </h1>

          <div className="mt-8 space-y-5">
            <label className="block space-y-2">
              <span className="text-xs uppercase text-text-secondary">Nome</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 w-full rounded-lg border border-border bg-base px-3 text-text-primary outline-none focus:border-accent"
                required
              />
            </label>

            <label className="block space-y-2">
              <span className="text-xs uppercase text-text-secondary">Nome de Usuário</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-secondary">
                  @
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s/g, '').toLowerCase())}
                  className="h-12 w-full rounded-lg border border-border bg-base pl-8 pr-3 text-text-primary outline-none focus:border-accent"
                  placeholder="username"
                />
              </div>
            </label>

            <label className="block space-y-2">
              <span className="text-xs uppercase text-text-secondary">Email</span>
              <input
                type="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 w-full rounded-lg border border-border bg-base px-3 text-text-primary outline-none focus:border-accent"
                required
              />
            </label>

            <label className="block space-y-2">
              <span className="text-xs uppercase text-text-secondary">Senha</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 w-full rounded-lg border border-border bg-base px-3 text-text-primary outline-none focus:border-accent"
                minLength={8}
                required
              />
              <span className="block text-[11px] text-text-secondary">
                Mínimo 8 caracteres, com letra e número.
              </span>
            </label>

            <label className="block space-y-2">
              <span className="text-xs uppercase text-text-secondary">Repetir Senha</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`h-12 w-full rounded-lg border bg-base px-3 text-text-primary outline-none focus:border-accent ${
                  confirmPassword && password !== confirmPassword
                    ? 'border-red-500'
                    : 'border-border'
                }`}
                minLength={8}
                required
              />
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-red-400">As senhas não conferem.</p>
              )}
            </label>

            {role === 'TRAINER' && (
              <div className="space-y-5 rounded-lg border border-border/60 bg-base/40 p-4">
                <p className="text-xs uppercase text-text-secondary">
                  Registro profissional (CREF)
                </p>

                <div className="grid grid-cols-3 gap-3">
                  <label className="col-span-2 block space-y-2">
                    <span className="text-xs uppercase text-text-secondary">Registro CREF</span>
                    <input
                      type="text"
                      value={cref}
                      onChange={(e) => setCref(e.target.value)}
                      placeholder="Ex: 012345-G"
                      className="h-12 w-full rounded-lg border border-border bg-base px-3 text-text-primary outline-none focus:border-accent"
                      required
                    />
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs uppercase text-text-secondary">UF</span>
                    <select
                      value={crefState}
                      onChange={(e) => setCrefState(e.target.value)}
                      className="h-12 w-full rounded-lg border border-border bg-base px-2 text-text-primary outline-none focus:border-accent"
                      required
                    >
                      <option value="" disabled>—</option>
                      {UF_OPTIONS.map((uf) => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-2">
                  <span className="text-xs uppercase text-text-secondary">Cidade do registro</span>
                  <input
                    type="text"
                    value={crefCity}
                    onChange={(e) => setCrefCity(e.target.value)}
                    placeholder="Ex: São Paulo"
                    className="h-12 w-full rounded-lg border border-border bg-base px-3 text-text-primary outline-none focus:border-accent"
                    required
                  />
                </label>
                <p className="text-xs leading-relaxed text-text-secondary">
                  Use o número da sua carteira (ex.: 012345-G) e a UF do conselho que a emitiu. Depois de entrar, envie
                  uma foto da carteira no seu perfil para ganhar o selo de CREF verificado.
                </p>
              </div>
            )}

            <label className="block space-y-2">
              <span className="text-xs uppercase text-text-secondary">
                Tipo de Conta
              </span>
              <div className="flex gap-4">
                <label
                  className={`flex flex-1 cursor-pointer items-center justify-center rounded-lg border px-4 py-3 transition ${
                    role === 'ALUNO'
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-border bg-base text-text-secondary'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value="ALUNO"
                    checked={role === 'ALUNO'}
                    onChange={() => setRole('ALUNO')}
                    className="sr-only"
                  />
                  <span className="text-sm font-bold uppercase">Aluno</span>
                </label>
                <label
                  className={`flex flex-1 cursor-pointer items-center justify-center rounded-lg border px-4 py-3 transition ${
                    role === 'TRAINER'
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-border bg-base text-text-secondary'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value="TRAINER"
                    checked={role === 'TRAINER'}
                    onChange={() => setRole('TRAINER')}
                    className="sr-only"
                  />
                  <span className="text-sm font-bold uppercase">Personal</span>
                </label>
              </div>
            </label>

            {role === 'TRAINER' && (
              <p className="rounded-lg border border-border/60 bg-base/40 px-4 py-3 text-xs text-text-secondary">
                Personal trainers precisam se cadastrar com CREF, então o botão "Continuar com
                Google" ainda não cria conta de personal automaticamente. Cadastre-se aqui
                normalmente e, depois de confirmar seu e-mail, use "Continuar com Google" com este
                mesmo e-mail sempre que quiser — sua conta de personal é vinculada automaticamente,
                sem precisar de senha nas próximas vezes.
              </p>
            )}
          </div>

          <label className="mt-5 flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border bg-base accent-accent"
            />
            <span className="text-xs text-text-secondary">
              Li e aceito os{' '}
              <Link to="/termos" target="_blank" className="text-accent underline transition hover:opacity-80">
                Termos de Uso
              </Link>{' '}
              e a{' '}
              <Link to="/privacidade" target="_blank" className="text-accent underline transition hover:opacity-80">
                Política de Privacidade
              </Link>
              .
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-5 rounded-lg border border-border px-4 py-3 text-sm text-accent">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 block min-h-12 w-full rounded-lg bg-accent px-5 font-bold uppercase text-black transition hover:opacity-90 disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? 'Criando conta...' : 'Cadastrar'}
          </button>

          <p className="mt-6 text-center text-sm text-text-secondary">
            Já tem uma conta?{' '}
            <Link to="/login" className="text-accent underline transition hover:opacity-80">
              Faça Login
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
