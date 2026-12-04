import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Dumbbell, Repeat } from 'lucide-react';
import { getMyRoutine, completeExercise } from '../api/student';
import { setWeightsToSend, useActiveWorkout } from '../hooks/useActiveWorkout';

type RoutineExercise = {
  id: string;
  series: number;
  reps: number;
  restTime: number;
  instructions?: string | null;
  exercise: {
    id: string;
    name: string;
    gifUrl?: string | null;
    muscle?: string | null;
    observations?: string | null;
  };
};

type RoutineData = {
  id: string;
  type?: string;
  exercises: Record<string, RoutineExercise[]>;
};

type Props = {
  // painel de onde o exercício foi aberto (aluno ou "Meu Treino" do personal)
  backTo: string;
};

// Detalhes de um exercício do treino do dia: execução, instruções, a carga de
// cada série e o "Concluir", que salva o exercício na evolução.
export function ExerciseDetailPage({ backTo }: Props) {
  const { routineExerciseId } = useParams<{ routineExerciseId: string }>();
  const navigate = useNavigate();
  const workout = useActiveWorkout();
  const [item, setItem] = useState<RoutineExercise | null>(null);
  const [day, setDay] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyRoutine()
      .then((routine: RoutineData) => {
        for (const [letter, exercises] of Object.entries(routine.exercises ?? {})) {
          const found = exercises.find((e) => e.id === routineExerciseId);
          if (found) {
            setItem(found);
            setDay(letter);
            workout.ensure(routine, letter);
            break;
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    // só ao abrir; o hook muda a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routineExerciseId]);

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl">
        <p className="animate-pulse font-body text-text-secondary">Carregando exercício...</p>
      </section>
    );
  }

  if (!item) {
    return (
      <section className="mx-auto max-w-5xl space-y-4">
        <BackLink to={backTo} />
        <p className="rounded-xl border border-border bg-card p-6 text-sm text-text-secondary">
          Exercício não encontrado na sua rotina atual.
        </p>
      </section>
    );
  }

  const done = !!workout.logged[item.id];
  const sets = Array.from(
    { length: item.series },
    (_, i) => workout.sets[item.id]?.[i] ?? workout.weights[item.id] ?? '',
  );

  async function handleConclude() {
    if (!item) return;
    setSaving(true);
    setError(null);
    try {
      await completeExercise(item.id, null, setWeightsToSend(sets) ?? []);
      workout.markLogged(item.id);
      navigate(backTo);
    } catch {
      setError('Não foi possível salvar. Confira sua conexão e tente de novo.');
    } finally {
      setSaving(false);
    }
  }

  const { exercise } = item;

  return (
    <section className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center gap-4 border-b border-border pb-6">
        <BackLink to={backTo} />
        <div className="min-w-0">
          <span className="block font-body text-xs font-bold uppercase tracking-widest text-accent">
            Treino {day}
          </span>
          <h1 className="font-title text-2xl uppercase text-text-primary sm:text-3xl">{exercise.name}</h1>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          {exercise.gifUrl && (
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-base">
              <img
                src={exercise.gifUrl}
                alt={exercise.name}
                className="max-h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <Stat icon={<Dumbbell size={16} />} label="Séries" value={String(item.series)} />
            <Stat icon={<Repeat size={16} />} label="Reps" value={String(item.reps)} />
            <Stat icon={<Clock size={16} />} label="Descanso" value={`${item.restTime}s`} />
          </div>

          {exercise.muscle && (
            <span className="inline-block rounded border border-border bg-base px-2.5 py-1 text-[10px] font-bold uppercase text-text-primary">
              Grupo Muscular: {exercise.muscle}
            </span>
          )}

          {item.instructions && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">
                Instrução do personal
              </span>
              <p className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm leading-relaxed text-text-primary">
                {item.instructions}
              </p>
            </div>
          )}

          {exercise.observations && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">
                Observações
              </span>
              <p className="rounded-xl border border-border bg-base px-4 py-3 text-sm leading-relaxed text-text-primary">
                {exercise.observations}
              </p>
            </div>
          )}
        </div>

        <div className="h-fit rounded-2xl border border-border/60 bg-card p-5 shadow-[0_4px_24px_rgba(0,0,0,0.4)] sm:p-6 lg:sticky lg:top-6">
          <div className="mb-5 border-b border-border/30 pb-4">
            <span className="block font-body text-xs font-bold uppercase tracking-widest text-accent">
              Carga por série
            </span>
            <p className="mt-1 text-xs text-text-secondary">
              Anote a carga de cada série. Elas ficam salvas na sua evolução ao concluir.
            </p>
          </div>

          <div className="space-y-3">
            {sets.map((value, i) => (
              <label
                key={i}
                className="flex items-center gap-3 rounded-xl border border-border/40 bg-base/40 px-4 py-3"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 font-number text-sm font-bold text-accent">
                  {i + 1}
                </span>
                <span className="flex-1 font-body text-sm text-text-primary">
                  Série {i + 1}
                  <span className="block text-xs text-text-secondary">{item.reps} reps</span>
                </span>
                <span className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={value}
                    disabled={done}
                    onChange={(e) => workout.setSetWeight(item.id, i, e.target.value, item.series)}
                    placeholder="0"
                    aria-label={`Carga da série ${i + 1} em kg`}
                    className="w-24 rounded-lg border border-border bg-base py-2 pl-3 pr-8 text-right font-number text-sm text-text-primary outline-none focus:border-accent disabled:opacity-60"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-text-secondary">
                    kg
                  </span>
                </span>
              </label>
            ))}
          </div>

          {error && (
            <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-400">
              {error}
            </p>
          )}

          {done ? (
            <div className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-6 py-4 font-body text-sm font-bold uppercase text-green-400">
              <CheckCircle2 size={18} />
              Exercício concluído
            </div>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleConclude}
              className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-4 font-body text-sm font-bold uppercase text-black transition hover:opacity-90 disabled:cursor-wait disabled:opacity-50"
            >
              <CheckCircle2 size={18} />
              {saving ? 'Salvando...' : 'Concluir'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function BackLink({ to }: { to: string }) {
  return (
    <Link
      to={to}
      aria-label="Voltar para o treino"
      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-accent transition hover:bg-base"
    >
      <ArrowLeft size={20} />
    </Link>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/40 bg-card p-3 text-center">
      <span className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
        <span className="text-accent">{icon}</span>
        {label}
      </span>
      <span className="mt-1 block font-number text-xl font-bold text-accent">{value}</span>
    </div>
  );
}
