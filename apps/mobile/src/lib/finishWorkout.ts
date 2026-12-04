import type { ClientWorkoutLog, Day, RoutineExercise } from '@personaltrainr/shared';
import type { ActiveWorkout } from '../stores/activeWorkout';
import { useActiveWorkoutStore } from '../stores/activeWorkout';
import { enqueueLogs, saveLocalSession } from './workoutQueue';
import { syncPendingLogs } from './sync';
import { uuid } from './uuid';

// "40", "40,5", "40.5 kg" -> número; vazio ou inválido -> null.
export function parseWeight(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number(value.replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 && n <= 1000 ? n : null;
}

// Carga de cada série digitada (inclusive a carga única antiga, repetida).
export function setValues(workout: ActiveWorkout, re: RoutineExercise): string[] {
  return Array.from(
    { length: re.series },
    (_, i) => workout.sets?.[re.id]?.[i] ?? workout.weights[re.id] ?? '',
  );
}

// Log do exercício com as cargas das séries; sem nenhuma carga, vai sem elas.
function buildLog(workout: ActiveWorkout, re: RoutineExercise, completedAt: string): ClientWorkoutLog {
  const sets = setValues(workout, re).map(parseWeight);
  const hasSets = sets.some((w) => w != null);
  return {
    clientId: uuid(),
    routineExerciseId: re.id,
    exerciseId: re.exerciseId,
    weightUsed: hasSets ? Math.max(...sets.filter((w): w is number => w != null)) : null,
    ...(hasSets ? { setWeights: sets } : {}),
    completedAt,
  };
}

// "Concluir" da tela do exercício: põe o exercício na fila na hora (vai para
// a evolução assim que houver internet) e o marca como feito no treino.
export function concludeExercise(params: { userId: string; day: Day; item: RoutineExercise; workout: ActiveWorkout }) {
  const { userId, day, item } = params;
  const store = useActiveWorkoutStore.getState();
  if (params.workout.day !== day) store.selectDay(userId, day);
  const workout = useActiveWorkoutStore.getState().byUser[userId] ?? params.workout;
  const log = buildLog(workout, item, new Date().toISOString());
  enqueueLogs(userId, [log]);
  store.markLogged(userId, item.id, log.clientId, log.completedAt, item.restTime);
  syncPendingLogs(userId);
}

// Grava o treino primeiro no aparelho (fila + diário) e só depois tenta
// enviar: finalizar nunca depende de ter internet. Os exercícios concluídos
// na tela de detalhes já estão na fila e entram só no diário.
export function finishWorkout(params: {
  userId: string;
  day: Day;
  title: string;
  exercises: RoutineExercise[];
  workout: ActiveWorkout;
}) {
  const { userId, day, title, exercises, workout } = params;
  const checked = exercises.filter((re) => workout.checked[re.id]);
  if (checked.length === 0) return;

  const logged = workout.logged ?? {};
  const logs = checked.filter((re) => !logged[re.id]).map((re) => buildLog(workout, re, workout.checked[re.id]));
  const clientIds = [...checked.map((re) => logged[re.id]).filter((id): id is string => !!id), ...logs.map((l) => l.clientId)];

  if (logs.length > 0) enqueueLogs(userId, logs);
  saveLocalSession(userId, {
    id: uuid(),
    day,
    title,
    startedAt: workout.startedAt ?? workout.checked[checked[0].id],
    finishedAt: new Date().toISOString(),
    exerciseCount: checked.length,
    clientIds,
  });
  syncPendingLogs(userId);
}
