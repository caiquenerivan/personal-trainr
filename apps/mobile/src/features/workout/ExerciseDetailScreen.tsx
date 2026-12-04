import { useCallback } from 'react';
import { BackHandler, StyleSheet, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { CheckCircle2, Clock, Dumbbell, Repeat, type LucideIcon } from 'lucide-react-native';
import type { Day, RoutineExercise } from '@personaltrainr/shared';
import { useAuth } from '../../stores/auth';
import { useActiveWorkout, useActiveWorkoutStore } from '../../stores/activeWorkout';
import { useMyRoutine } from '../../hooks/useWorkoutData';
import { concludeExercise, setValues } from '../../lib/finishWorkout';
import { showToast } from '../../stores/toast';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { PageHeader } from '../../components/PageHeader';
import { ScrollScreen } from '../../components/ScrollScreen';
import { Text } from '../../components/Text';
import { colors, fonts, radius } from '../../theme';

// Página de um exercício do treino do dia: execução, instruções, a carga de
// cada série e o "Concluir", que salva o exercício na evolução.
export function ExerciseDetailScreen({ id, from }: { id: string; from?: string }) {
  const userId = useAuth((s) => s.user!.id);
  const routineQuery = useMyRoutine();
  const workout = useActiveWorkout(userId);
  const setSetWeight = useActiveWorkoutStore((s) => s.setSetWeight);

  // volta ao painel de onde veio (o Drawer voltaria sempre para o início)
  const goBack = useCallback(() => router.navigate(from === 'trainer' ? '/meu-treino' : '/'), [from]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );

  let item: RoutineExercise | undefined;
  let day: Day | undefined;
  for (const [letter, exercises] of Object.entries(routineQuery.data?.exercises ?? {})) {
    const found = exercises?.find((e) => e.id === id);
    if (found) {
      item = found;
      day = letter as Day;
      break;
    }
  }

  if (!item || !day) {
    return (
      <ScrollScreen>
        <PageHeader title="Exercício" onBack={goBack} />
        <Text style={styles.muted}>
          {routineQuery.isPending ? 'Carregando exercício...' : 'Exercício não encontrado na sua rotina atual.'}
        </Text>
      </ScrollScreen>
    );
  }

  const current = item;
  const currentDay = day;
  const { exercise } = current;
  const done = !!workout.logged?.[current.id];
  const sets = setValues(workout, current);

  function handleConclude() {
    concludeExercise({ userId, day: currentDay, item: current, workout });
    showToast('Exercício concluído. Cargas salvas na sua evolução.');
    goBack();
  }

  return (
    <ScrollScreen>
      <PageHeader eyebrow={`Treino ${day}`} title={exercise.name} onBack={goBack} />

      {exercise.gifUrl && (
        <View style={styles.media}>
          <Image
            source={{ uri: exercise.gifUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            cachePolicy="disk"
            autoplay
            accessibilityLabel={`Animação do exercício ${exercise.name}`}
          />
        </View>
      )}

      <View style={styles.stats}>
        <Stat icon={Dumbbell} label="Séries" value={String(current.series)} />
        <Stat icon={Repeat} label="Reps" value={String(current.reps)} />
        <Stat icon={Clock} label="Descanso" value={`${current.restTime}s`} />
      </View>

      {exercise.muscle && (
        <View style={styles.chip}>
          <Text style={styles.chipText}>Grupo Muscular: {exercise.muscle}</Text>
        </View>
      )}

      {current.instructions ? (
        <View style={styles.obs}>
          <Text style={styles.obsLabel}>Instrução do personal</Text>
          <Text style={[styles.obsText, styles.instructionsText]}>{current.instructions}</Text>
        </View>
      ) : null}

      {exercise.observations && (
        <View style={styles.obs}>
          <Text style={styles.obsLabel}>Observações</Text>
          <Text style={styles.obsText}>{exercise.observations}</Text>
        </View>
      )}

      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.eyebrow}>Carga por série</Text>
          <Text style={styles.hint}>Anote a carga de cada série. Elas ficam salvas na sua evolução ao concluir.</Text>
        </View>

        {sets.map((value, i) => (
          <View key={i} style={styles.setRow}>
            <View style={styles.setBadge}>
              <Text style={styles.setBadgeText}>{i + 1}</Text>
            </View>
            <View style={styles.setInfo}>
              <Text style={styles.setName}>Série {i + 1}</Text>
              <Text style={styles.setReps}>{current.reps} reps</Text>
            </View>
            <View style={styles.inputWrap}>
              <TextInput
                value={value}
                onChangeText={(v) => setSetWeight(userId, current.id, i, v, current.series)}
                editable={!done}
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
                keyboardType="decimal-pad"
                selectionColor={colors.accent}
                maxLength={6}
                style={[styles.input, done && styles.inputDone]}
                accessibilityLabel={`Carga da série ${i + 1} em kg`}
              />
              <Text style={styles.kg}>kg</Text>
            </View>
          </View>
        ))}

        {done ? (
          <View style={styles.done}>
            <CheckCircle2 size={18} color={colors.success} />
            <Text style={styles.doneText}>Exercício concluído</Text>
          </View>
        ) : (
          <Button title="Concluir" onPress={handleConclude} icon={<CheckCircle2 size={18} color={colors.black} />} />
        )}
      </Card>
    </ScrollScreen>
  );
}

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <View style={styles.statLabelRow}>
        <Icon size={14} color={colors.accent} />
        <Text style={styles.statLabel}>{label}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.textSecondary },
  media: {
    aspectRatio: 1,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(74,74,74,0.6)',
    backgroundColor: colors.base,
    overflow: 'hidden',
  },
  stats: { flexDirection: 'row', gap: 12 },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(74,74,74,0.4)',
    backgroundColor: colors.card,
    paddingVertical: 12,
  },
  statLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statLabel: { fontFamily: fonts.bodyBold, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, color: colors.textSecondary },
  statValue: { fontFamily: fonts.number, fontSize: 20, color: colors.accent },
  chip: {
    alignSelf: 'flex-start',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.base,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 10, textTransform: 'uppercase' },
  obs: { gap: 6 },
  obsLabel: { fontFamily: fonts.bodyBold, fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: colors.textSecondary },
  obsText: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.base,
    paddingHorizontal: 16,
    paddingVertical: 12,
    lineHeight: 20,
  },
  instructionsText: { borderColor: 'rgba(175,145,80,0.4)', backgroundColor: 'rgba(175,145,80,0.1)' },
  card: { gap: 12 },
  cardHeader: { gap: 4, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(74,74,74,0.3)' },
  eyebrow: { fontFamily: fonts.bodyBold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 2, color: colors.accent },
  hint: { fontSize: 12, color: colors.textSecondary },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(74,74,74,0.4)',
    backgroundColor: 'rgba(51,51,51,0.4)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  setBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(175,145,80,0.1)',
  },
  setBadgeText: { fontFamily: fonts.number, fontSize: 14, color: colors.accent },
  setInfo: { flex: 1 },
  setName: { fontSize: 14 },
  setReps: { fontSize: 12, color: colors.textSecondary },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: {
    width: 76,
    height: 44,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.base,
    color: colors.textPrimary,
    textAlign: 'right',
    paddingHorizontal: 10,
    fontFamily: fonts.number,
    fontSize: 15,
  },
  inputDone: { opacity: 0.6 },
  kg: { fontSize: 12, color: colors.textSecondary },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(74,222,128,0.3)',
    backgroundColor: 'rgba(74,222,128,0.1)',
  },
  doneText: { fontFamily: fonts.bodyBold, fontSize: 13, textTransform: 'uppercase', color: colors.success },
});
