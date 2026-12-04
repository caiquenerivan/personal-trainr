import { useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { Check, CheckCheck, Dumbbell, RotateCcw, Video } from 'lucide-react';
import {
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_SUBJECT_LABELS,
  listAdminFeedback,
  updateFeedbackStatus,
  type AdminFeedback,
  type FeedbackStatus,
} from '../../api/feedback';

const ROLE_LABELS: Record<AdminFeedback['role'], string> = { ALUNO: 'Aluno', TRAINER: 'Personal', ADMIN: 'Admin' };
const STATUS_STYLES: Record<FeedbackStatus, string> = {
  NEW: 'bg-yellow-900/40 text-yellow-400',
  READ: 'bg-base text-text-secondary',
  DONE: 'bg-green-900/40 text-green-400',
};
const FILTERS: { value: FeedbackStatus | ''; label: string }[] = [
  { value: 'NEW', label: 'Novos' },
  { value: 'READ', label: 'Lidos' },
  { value: 'DONE', label: 'Resolvidos' },
  { value: '', label: 'Todos' },
];

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function AdminFeedbackPage() {
  const [filter, setFilter] = useState<FeedbackStatus | ''>('NEW');
  const [feedbacks, setFeedbacks] = useState<AdminFeedback[]>([]);
  const [counts, setCounts] = useState<Record<FeedbackStatus, number>>({ NEW: 0, READ: 0, DONE: 0 });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(null);

  function showToast(msg: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  function load(status: FeedbackStatus | '') {
    setLoading(true);
    listAdminFeedback(status || undefined)
      .then((data) => {
        setFeedbacks(data.feedbacks);
        setCounts(data.counts);
      })
      .catch(() => showToast('Erro ao carregar feedback'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load(filter);
  }, [filter]);

  async function changeStatus(item: AdminFeedback, status: FeedbackStatus) {
    setUpdatingId(item.id);
    try {
      await updateFeedbackStatus(item.id, status);
      showToast(`Marcado como ${FEEDBACK_STATUS_LABELS[status].toLowerCase()}`);
      load(filter);
    } catch (err: unknown) {
      const msg = err instanceof AxiosError ? err.response?.data?.message || 'Erro ao atualizar status' : 'Erro ao atualizar status';
      showToast(msg);
    } finally {
      setUpdatingId(null);
    }
  }

  const actionClass =
    'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs uppercase text-text-secondary transition hover:bg-base hover:text-accent disabled:opacity-50';

  return (
    <section className="mx-auto max-w-7xl">
      <div>
        <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-accent">PAINEL ADMIN</span>
        <h1 className="mt-2 font-title text-4xl uppercase text-white sm:text-5xl">Feedback</h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-text-secondary">
          Sugestões, correções de animação e problemas enviados por alunos e personais.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          const count = f.value ? counts[f.value] : counts.NEW + counts.READ + counts.DONE;
          return (
            <button
              key={f.label}
              onClick={() => setFilter(f.value)}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase transition ${
                active ? 'bg-accent text-black' : 'bg-base text-text-secondary hover:text-accent'
              }`}
            >
              {f.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="rounded-xl bg-card px-5 py-8 text-center text-sm text-text-secondary">Carregando...</p>
        ) : feedbacks.length === 0 ? (
          <p className="rounded-xl bg-card px-5 py-8 text-center text-sm text-text-secondary">Nenhum feedback aqui.</p>
        ) : (
          feedbacks.map((item) => (
            <article key={item.id} className="rounded-xl bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs uppercase ${STATUS_STYLES[item.status]}`}>
                  {FEEDBACK_STATUS_LABELS[item.status]}
                </span>
                <span className="rounded-full bg-base px-3 py-1 text-xs uppercase text-accent">
                  {FEEDBACK_SUBJECT_LABELS[item.subject]}
                </span>
                <span className="ml-auto text-xs text-text-secondary">{formatDateTime(item.createdAt)}</span>
              </div>

              <p className="mt-3 text-sm text-text-secondary">
                <strong className="text-text-primary">{item.user.name}</strong> · {ROLE_LABELS[item.role]} · {item.user.email}
              </p>

              {(item.exercise || item.referenceUrl) && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.exercise && (
                    <span className="inline-flex items-center gap-2 rounded-lg bg-base px-3 py-1.5 text-xs text-text-primary">
                      <Dumbbell size={14} className="text-accent" />
                      {item.exercise.name}
                    </span>
                  )}
                  {item.referenceUrl && (
                    <a
                      href={item.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      title={item.referenceUrl}
                      className="inline-flex max-w-full items-center gap-2 rounded-lg bg-base px-3 py-1.5 text-xs text-accent hover:underline"
                    >
                      <Video size={14} className="shrink-0" />
                      <span className="truncate">Vídeo de referência</span>
                    </a>
                  )}
                </div>
              )}

              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-text-primary">{item.message}</p>

              <div className="mt-4 flex flex-wrap justify-end gap-1 border-t border-border/60 pt-3">
                {item.status === 'NEW' && (
                  <button onClick={() => changeStatus(item, 'READ')} disabled={updatingId === item.id} className={actionClass}>
                    <Check size={14} />
                    Marcar como lido
                  </button>
                )}
                {item.status !== 'DONE' && (
                  <button onClick={() => changeStatus(item, 'DONE')} disabled={updatingId === item.id} className={actionClass}>
                    <CheckCheck size={14} />
                    Resolvido
                  </button>
                )}
                {item.status !== 'NEW' && (
                  <button onClick={() => changeStatus(item, 'NEW')} disabled={updatingId === item.id} className={actionClass}>
                    <RotateCcw size={14} />
                    Reabrir
                  </button>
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
