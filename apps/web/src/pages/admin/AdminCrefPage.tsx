import { useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { BadgeCheck, Copy, ExternalLink, ImageOff, X } from 'lucide-react';
import { listCrefReviews, reviewCref, type CrefReview, type CrefStatus } from '../../api/admin';

// Busca pública de registrados do CONFEF (tem captcha: a conferência é manual).
const CONFEF_SEARCH_URL = 'https://www.confef.org.br/registrados/';

const FILTERS: { value: CrefStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'REJECTED', label: 'Recusados' },
  { value: 'VERIFIED', label: 'Verificados' },
];

const REJECT_REASONS = [
  'Registro não encontrado no CONFEF',
  'Registro inativo ou suspenso',
  'Nome não confere com o registro',
  'UF diferente da do registro',
  'Foto da carteira ilegível',
];

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
}

export function AdminCrefPage() {
  const [filter, setFilter] = useState<CrefStatus>('PENDING');
  const [items, setItems] = useState<CrefReview[]>([]);
  const [counts, setCounts] = useState<Record<CrefStatus, number>>({ PENDING: 0, VERIFIED: 0, REJECTED: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(null);

  function showToast(msg: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  function load(status: CrefStatus) {
    setLoading(true);
    listCrefReviews(status)
      .then((data) => {
        setItems(data.trainers);
        setCounts(data.counts);
      })
      .catch(() => showToast('Erro ao carregar a fila de verificação'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load(filter);
  }, [filter]);

  async function decide(item: CrefReview, decision: { approve: true } | { approve: false; reason: string }) {
    setBusyId(item.userId);
    try {
      await reviewCref(item.userId, decision);
      showToast(decision.approve ? `${item.user.name}: CREF verificado` : `${item.user.name}: CREF recusado`);
      setRejecting(null);
      setReason('');
      load(filter);
    } catch (err) {
      const msg = err instanceof AxiosError ? err.response?.data?.message || 'Erro ao salvar' : 'Erro ao salvar';
      showToast(msg);
    } finally {
      setBusyId(null);
    }
  }

  function copyCref(cref: string) {
    navigator.clipboard?.writeText(cref).then(
      () => showToast(`${cref} copiado`),
      () => showToast('Não foi possível copiar'),
    );
  }

  return (
    <section className="mx-auto max-w-7xl">
      <div>
        <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-accent">PAINEL ADMIN</span>
        <h1 className="mt-2 font-title text-4xl uppercase text-white sm:text-5xl">Verificação de CREF</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
          Confira cada registro na{' '}
          <a href={CONFEF_SEARCH_URL} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
            busca de registrados do CONFEF
          </a>
          : número, nome e situação. Só personais verificados aparecem na busca do app. A foto da carteira é apagada
          depois da decisão.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-lg px-4 py-2 text-xs font-bold uppercase transition ${
              filter === f.value ? 'bg-accent text-black' : 'bg-base text-text-secondary hover:text-accent'
            }`}
          >
            {f.label} ({counts[f.value]})
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="rounded-xl bg-card px-5 py-8 text-center text-sm text-text-secondary">Carregando...</p>
        ) : items.length === 0 ? (
          <p className="rounded-xl bg-card px-5 py-8 text-center text-sm text-text-secondary">Nenhum personal aqui.</p>
        ) : (
          items.map((item) => (
            <article key={item.userId} className="grid gap-5 rounded-xl bg-card p-5 md:grid-cols-[220px_1fr]">
              {item.cardUrl ? (
                <a href={item.cardUrl} target="_blank" rel="noopener noreferrer" title="Abrir foto em tamanho real">
                  <img
                    src={item.cardUrl}
                    alt={`Carteira do CREF de ${item.user.name}`}
                    className="h-40 w-full rounded-lg bg-base object-contain md:h-full md:max-h-52"
                  />
                </a>
              ) : (
                <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-lg bg-base text-xs text-text-secondary md:h-full md:max-h-52">
                  <ImageOff size={22} />
                  {item.crefStatus === 'PENDING' ? 'Sem foto da carteira' : 'Foto apagada após a análise'}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-number text-2xl text-accent">{item.cref}</span>
                  <button
                    onClick={() => copyCref(item.cref)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs uppercase text-text-secondary transition hover:bg-base hover:text-accent"
                  >
                    <Copy size={13} /> Copiar
                  </button>
                  <a
                    href={CONFEF_SEARCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs uppercase text-text-secondary transition hover:bg-base hover:text-accent"
                  >
                    <ExternalLink size={13} /> Buscar no CONFEF
                  </a>
                </div>
                <p className="mt-2 text-sm text-text-primary">
                  <strong>{item.user.name}</strong> · @{item.user.username}
                </p>
                <p className="text-xs text-text-secondary">
                  {item.user.email} · Registro em {item.crefCity}/{item.crefState}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  Cadastro {formatDate(item.user.createdAt)} · Carteira enviada {formatDate(item.crefSubmittedAt)}
                  {item.crefReviewedAt && ` · Analisado ${formatDate(item.crefReviewedAt)}`}
                </p>
                {item.crefRejectionReason && (
                  <p className="mt-2 text-sm text-red-400">Motivo da recusa: {item.crefRejectionReason}</p>
                )}

                {rejecting === item.userId ? (
                  <div className="mt-4 space-y-3 rounded-lg border border-border/60 p-4">
                    <div className="flex flex-wrap gap-2">
                      {REJECT_REASONS.map((r) => (
                        <button
                          key={r}
                          onClick={() => setReason(r)}
                          className={`rounded-full px-3 py-1 text-xs transition ${
                            reason === r ? 'bg-accent text-black' : 'bg-base text-text-secondary hover:text-accent'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={300}
                      placeholder="Motivo (vai no e-mail para o personal)"
                      className="w-full rounded-lg border border-border bg-base p-3 text-sm text-text-primary outline-none focus:border-accent"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setRejecting(null);
                          setReason('');
                        }}
                        className="rounded-lg px-4 py-2 text-xs uppercase text-text-secondary hover:text-text-primary"
                      >
                        Cancelar
                      </button>
                      <button
                        disabled={reason.trim().length < 3 || busyId === item.userId}
                        onClick={() => decide(item, { approve: false, reason: reason.trim() })}
                        className="rounded-lg bg-red-500/80 px-4 py-2 text-xs font-bold uppercase text-white transition hover:bg-red-500 disabled:opacity-50"
                      >
                        Recusar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {item.crefStatus !== 'VERIFIED' && (
                      <button
                        disabled={busyId === item.userId}
                        onClick={() => decide(item, { approve: true })}
                        className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-bold uppercase text-black transition hover:opacity-90 disabled:opacity-50"
                      >
                        <BadgeCheck size={14} /> Aprovar
                      </button>
                    )}
                    <button
                      disabled={busyId === item.userId}
                      onClick={() => {
                        setRejecting(item.userId);
                        setReason('');
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-500/50 px-4 py-2 text-xs font-bold uppercase text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <X size={14} /> {item.crefStatus === 'VERIFIED' ? 'Revogar verificação' : 'Recusar'}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-card px-5 py-3 text-sm text-text-primary shadow-lg animate-fade-in">
          {toast}
        </div>
      )}
    </section>
  );
}
