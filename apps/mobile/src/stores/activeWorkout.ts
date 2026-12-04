import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Day } from '@personaltrainr/shared';
import { kvStorage } from '../lib/kvStorage';

// Treino em andamento: persiste no aparelho para o aluno poder fechar o app
// (ou ele ser morto pelo sistema) no meio do treino sem perder o que marcou.
export type ActiveWorkout = {
  day: Day;
  startedAt: string | null;
  // routineExerciseId -> horário em que foi marcado (vira o completedAt)
  checked: Record<string, string>;
  // carga única da lista (versão antiga): vira o valor inicial das séries
  weights: Record<string, string>;
  // carga de cada série, por exercício da rotina
  sets?: Record<string, string[]>;
  // routineExerciseId -> clientId do log já posto na fila pelo "Concluir"
  logged?: Record<string, string>;
  restEndsAt: number | null;
};

const emptyWorkout = (day: Day = 'A'): ActiveWorkout => ({
  day,
  startedAt: null,
  checked: {},
  weights: {},
  restEndsAt: null,
});

type ActiveWorkoutState = {
  byUser: Record<string, ActiveWorkout>;
  selectDay: (userId: string, day: Day) => void;
  toggle: (userId: string, routineExerciseId: string, restSeconds: number) => void;
  setWeight: (userId: string, routineExerciseId: string, value: string) => void;
  setSetWeight: (userId: string, routineExerciseId: string, index: number, value: string, series: number) => void;
  markLogged: (userId: string, routineExerciseId: string, clientId: string, completedAt: string, restSeconds: number) => void;
  stopRest: (userId: string) => void;
  reset: (userId: string) => void;
  forget: (userId: string) => void;
};

export const useActiveWorkoutStore = create<ActiveWorkoutState>()(
  persist(
    (set) => {
      const update = (userId: string, fn: (w: ActiveWorkout) => ActiveWorkout) =>
        set((state) => ({
          byUser: { ...state.byUser, [userId]: fn(state.byUser[userId] ?? emptyWorkout()) },
        }));

      return {
        byUser: {},

        // Trocar de letra só muda o treino exibido: o que já foi marcado (e
        // concluído) nas outras letras continua lá ao voltar, como no web.
        // As marcações só são limpas ao finalizar ou num treino velho (12 h).
        selectDay: (userId, day) => update(userId, (w) => (w.day === day ? w : { ...w, day })),

        toggle: (userId, routineExerciseId, restSeconds) =>
          update(userId, (w) => {
            // já na fila pelo Concluir: continua marcado
            if (w.logged?.[routineExerciseId]) return w;
            const checked = { ...w.checked };
            const nowIso = new Date().toISOString();
            if (checked[routineExerciseId]) {
              delete checked[routineExerciseId];
              return { ...w, checked, restEndsAt: null };
            }
            checked[routineExerciseId] = nowIso;
            return {
              ...w,
              checked,
              startedAt: w.startedAt ?? nowIso,
              restEndsAt: restSeconds > 0 ? Date.now() + restSeconds * 1000 : null,
            };
          }),

        setWeight: (userId, routineExerciseId, value) =>
          update(userId, (w) => ({ ...w, weights: { ...w.weights, [routineExerciseId]: value } })),

        setSetWeight: (userId, routineExerciseId, index, value, series) =>
          update(userId, (w) => {
            const current = w.sets?.[routineExerciseId] ?? Array.from({ length: series }, () => w.weights[routineExerciseId] ?? '');
            const next = Array.from({ length: series }, (_, i) => (i === index ? value : (current[i] ?? '')));
            return { ...w, sets: { ...w.sets, [routineExerciseId]: next } };
          }),

        markLogged: (userId, routineExerciseId, clientId, completedAt, restSeconds) =>
          update(userId, (w) => ({
            ...w,
            checked: { ...w.checked, [routineExerciseId]: completedAt },
            logged: { ...w.logged, [routineExerciseId]: clientId },
            startedAt: w.startedAt ?? completedAt,
            restEndsAt: restSeconds > 0 ? Date.now() + restSeconds * 1000 : null,
          })),

        stopRest: (userId) => update(userId, (w) => ({ ...w, restEndsAt: null })),

        // Mantém a carga digitada: na próxima vez o aluno já vê a última usada.
        reset: (userId) => update(userId, (w) => ({ ...emptyWorkout(w.day), weights: w.weights, sets: w.sets })),

        forget: (userId) =>
          set((state) => {
            const byUser = { ...state.byUser };
            delete byUser[userId];
            return { byUser };
          }),
      };
    },
    {
      name: 'personaltrainr.activeWorkout',
      storage: createJSONStorage(() => kvStorage),
    },
  ),
);

export function useActiveWorkout(userId: string): ActiveWorkout {
  return useActiveWorkoutStore((s) => s.byUser[userId]) ?? EMPTY;
}

const EMPTY = emptyWorkout();
