import { useState } from 'react';
import { userGet, userRemove, userSet } from '../utils/userStorage';

type RoutineLike = {
  id: string;
  type?: string;
  exercises?: Record<string, Array<{ id: string; exercise?: { id: string } }>>;
};

type LogLike = { routineExerciseId?: string | null; exerciseId?: string | null; completedAt: string };

type Saved = {
  routineId: string;
  letter: string;
  checked: Record<string, boolean>;
  // carga única digitada na lista (versão antiga): vira o valor inicial das séries
  weights: Record<string, string>;
  // carga de cada série, por exercício da rotina
  sets?: Record<string, string[]>;
  // exercícios já salvos pelo "Concluir" da página de detalhes: o Finalizar não reenvia
  logged?: Record<string, boolean>;
  updatedAt: number;
};

// "40", "40,5", "40.5 kg" -> número; vazio ou inválido -> null.
export function parseWeight(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number(value.replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 && n <= 1000 ? n : null;
}

// Cargas das séries para enviar; undefined quando nenhuma foi digitada.
export function setWeightsToSend(values: string[] | undefined): Array<number | null> | undefined {
  const parsed = (values ?? []).map(parseWeight);
  return parsed.some((w) => w != null) ? parsed : undefined;
}

const KEY = 'activeWorkout';
// Treino marcado e não finalizado há mais que isso é de outro dia: começa de
// novo (as cargas digitadas ficam, como referência da última vez).
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function routineLetters(routine: RoutineLike | null | undefined): string[] {
  return routine?.type?.split('') ?? ['A', 'B', 'C', 'D', 'E'];
}

// Letra seguinte à do treino mais recente do histórico (A → B → C → A…).
// Sem histórico desta rotina, a primeira letra que tem exercícios.
export function nextLetter(routine: RoutineLike, logs: LogLike[]): string {
  const letters = routineLetters(routine);
  const byRoutineExercise = new Map<string, string>();
  const byExercise = new Map<string, string>();
  for (const [day, exercises] of Object.entries(routine.exercises ?? {})) {
    for (const re of exercises ?? []) {
      byRoutineExercise.set(re.id, day);
      if (re.exercise?.id && !byExercise.has(re.exercise.id)) byExercise.set(re.exercise.id, day);
    }
  }
  const latest = [...logs]
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
    .map((log) => (log.routineExerciseId && byRoutineExercise.get(log.routineExerciseId)) || (log.exerciseId && byExercise.get(log.exerciseId)))
    .find((day): day is string => !!day);
  if (latest && letters.includes(latest)) {
    return letters[(letters.indexOf(latest) + 1) % letters.length];
  }
  return letters.find((l) => (routine.exercises?.[l]?.length ?? 0) > 0) ?? letters[0];
}

function read(): Saved | null {
  try {
    const raw = userGet(KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

// Treino em andamento (letra, exercícios marcados e cargas) guardado no
// navegador: recarregar a página ou sair dela não perde o que foi feito.
export function useActiveWorkout() {
  const [state, setState] = useState<Saved | null>(null);

  function save(next: Saved) {
    userSet(KEY, JSON.stringify(next));
    setState(next);
  }

  // a partir do estado mais recente: dois toques seguidos não se perdem
  function update(patch: (prev: Saved) => Partial<Saved>) {
    setState((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch(prev), updatedAt: Date.now() };
      userSet(KEY, JSON.stringify(next));
      return next;
    });
  }

  return {
    letter: state?.letter ?? 'A',
    checked: state?.checked ?? {},
    weights: state?.weights ?? {},
    sets: state?.sets ?? {},
    logged: state?.logged ?? {},

    // Chamado ao carregar a rotina e o histórico.
    restore(routine: RoutineLike, logs: LogLike[]) {
      const saved = read();
      if (saved && saved.routineId === routine.id && Date.now() - saved.updatedAt < MAX_AGE_MS) {
        setState(saved);
        return;
      }
      const sameRoutine = saved?.routineId === routine.id;
      save({
        routineId: routine.id,
        letter: nextLetter(routine, logs),
        checked: {},
        weights: sameRoutine ? saved!.weights : {},
        sets: sameRoutine ? (saved!.sets ?? {}) : {},
        updatedAt: Date.now(),
      });
    },

    // Página de detalhes aberta direto (link ou recarga): usa o treino salvo
    // ou começa um no dia do exercício, sem olhar o histórico.
    ensure(routine: RoutineLike, letter: string) {
      const saved = read();
      if (saved && saved.routineId === routine.id && Date.now() - saved.updatedAt < MAX_AGE_MS) {
        setState(saved);
        return;
      }
      const sameRoutine = saved?.routineId === routine.id;
      save({
        routineId: routine.id,
        letter,
        checked: {},
        weights: sameRoutine ? saved!.weights : {},
        sets: sameRoutine ? (saved!.sets ?? {}) : {},
        updatedAt: Date.now(),
      });
    },

    selectLetter(letter: string) {
      update(() => ({ letter }));
    },

    toggle(id: string) {
      // já salvo pelo Concluir: continua marcado
      update((prev) => (prev.logged?.[id] ? {} : { checked: { ...prev.checked, [id]: !prev.checked[id] } }));
    },

    setSetWeight(id: string, index: number, value: string, series: number) {
      update((prev) => {
        const current = prev.sets?.[id] ?? Array.from({ length: series }, () => prev.weights[id] ?? '');
        const next = Array.from({ length: series }, (_, i) => (i === index ? value : (current[i] ?? '')));
        return { sets: { ...prev.sets, [id]: next } };
      });
    },

    // Exercício salvo no servidor pelo Concluir: marcado e fora do Finalizar.
    markLogged(id: string) {
      update((prev) => ({
        checked: { ...prev.checked, [id]: true },
        logged: { ...prev.logged, [id]: true },
      }));
    },

    setWeight(id: string, value: string) {
      update((prev) => ({ weights: { ...prev.weights, [id]: value } }));
    },

    // Depois de finalizar: limpa as marcações, mantém as cargas e já deixa
    // selecionada a próxima letra.
    finish(routine: RoutineLike) {
      const letters = routineLetters(routine);
      update((prev) => ({
        checked: {},
        logged: {},
        letter: letters[(letters.indexOf(prev.letter) + 1) % letters.length],
      }));
    },

    clear() {
      userRemove(KEY);
      setState(null);
    },
  };
}
