import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AxiosError } from 'axios';
import { MessageSquare, Send, Video, X } from 'lucide-react';
import { ExercisePicker } from '../components/ExercisePicker';
import {
  FEEDBACK_MESSAGE_MAX,
  FEEDBACK_SUBJECTS,
  FEEDBACK_SUBJECT_LABELS,
  listFeedbackExercises,
  sendFeedback,
  type FeedbackExercise,
  type FeedbackSubject,
} from '../api/feedback';

// Aba "Sugestões / Feedback", igual para aluno e personal.
export function FeedbackPage() {
  const [subject, setSubject] = useState<FeedbackSubject>('SUGGESTION');
  const [message, setMessage] = useState('');
  const [exerciseId, setExerciseId] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [exercises, setExercises] = useState<FeedbackExercise[] | null>(null);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(null);

  function showToast(msg: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  // A lista de exercícios só é carregada quando o assunto pede.
  useEffect(() => {
    if (subject !== 'EXERCISE' || exercises) return;
    listFeedbackExercises()
      .then(setExercises)
      .catch(() => setExercises([]));
  }, [subject, exercises]);

  const trimmed = message.trim();
  const canSend = trimmed.length >= 5 && !sending;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    try {
      await sendFeedback({
        subject,
        message: trimmed,
        exerciseId: subject === 'EXERCISE' && exerciseId ? exerciseId : null,
        referenceUrl: subject === 'EXERCISE' && referenceUrl.trim() ? referenceUrl.trim() : null,
      });
      setMessage('');
      setExerciseId('');
      setReferenceUrl('');
      showToast('Mensagem enviada! Obrigado pelo feedback.');
    } catch (err: unknown) {
      const msg = err instanceof AxiosError ? err.response?.data?.message || 'Erro ao enviar mensagem' : 'Erro ao enviar mensagem';
      showToast(msg);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl">
      {toast && (
        <div className="fixed right-4 top-4 z-50 flex items-center gap-3 rounded-xl border border-accent/40 bg-card px-5 py-3 shadow-lg shadow-black/40 animate-slide-up" role="status">
          <span className="font-body text-sm text-text-primary">{toast}</span>
          <button onClick={() => setToast(null)} className="text-text-secondary hover:text-text-primary" aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      <div>
        <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-accent">FALE COM A GENTE</span>
        <h1 className="mt-2 font-title text-4xl uppercase text-white sm:text-5xl">Sugestões / Feedback</h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-text-secondary">
          Viu uma animação errada, teve um problema ou tem uma ideia? Conte pra gente: toda mensagem é lida.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 max-w-3xl space-y-6 rounded-2xl border border-border bg-card p-6 md:p-8">
        <fieldset>
          <legend className="mb-3 text-[10px] font-bold uppercase tracking-wider text-text-secondary">Sobre o que você quer falar?</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {FEEDBACK_SUBJECTS.map((value) => {
              const active = subject === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSubject(value)}
                  className={`rounded-lg px-4 py-2.5 text-xs font-bold uppercase transition ${
                    active ? 'bg-accent text-black' : 'bg-base text-text-secondary hover:text-accent'
                  }`}
                >
                  {FEEDBACK_SUBJECT_LABELS[value]}
                </button>
              );
            })}
          </div>
        </fieldset>

        {subject === 'EXERCISE' && (
          <div className="space-y-1.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary">Qual exercício? (opcional)</span>
            {exercises === null ? (
              <p className="text-sm text-text-secondary">Carregando exercícios...</p>
            ) : (
              <ExercisePicker options={exercises} value={exerciseId} onChange={setExerciseId} />
            )}
          </div>
        )}

        {subject === 'EXERCISE' && (
          <label className="block space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Vídeo de referência (opcional)
            </span>
            <div className="relative">
              <Video size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
              <input
                type="url"
                inputMode="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://youtube.com/..."
                maxLength={500}
                className="w-full rounded-lg border border-border bg-base p-3 pl-10 font-body text-sm text-text-primary outline-none transition focus:border-accent"
              />
            </div>
            <span className="block text-[11px] text-text-secondary">
              Link do YouTube, Instagram ou outro site mostrando a execução certa.
            </span>
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">Mensagem</span>
          <div className="relative">
            <MessageSquare size={16} className="absolute left-3 top-3 text-accent" />
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                subject === 'EXERCISE'
                  ? 'Ex.: na animação o braço sobe demais, a pegada deveria ser pronada...'
                  : 'Escreva sua mensagem...'
              }
              rows={6}
              maxLength={FEEDBACK_MESSAGE_MAX}
              required
              className="w-full resize-y rounded-lg border border-border bg-base p-3 pl-10 font-body text-sm text-text-primary outline-none transition focus:border-accent"
            />
          </div>
          <span className="block text-right text-[11px] text-text-secondary">
            {message.length}/{FEEDBACK_MESSAGE_MAX}
          </span>
        </label>

        <button
          type="submit"
          disabled={!canSend}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-bold uppercase text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send size={16} />
          {sending ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
    </section>
  );
}
