import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronDown, Dumbbell, Send, X } from 'lucide-react-native';
import {
  FEEDBACK_MESSAGE_MAX,
  FEEDBACK_SUBJECTS,
  FEEDBACK_SUBJECT_LABELS,
  type FeedbackExercise,
  type FeedbackSubject,
} from '@personaltrainr/shared';
import { feedbackApi, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../stores/auth';
import { showToast } from '../../stores/toast';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { PageHeader } from '../../components/PageHeader';
import { ScrollScreen } from '../../components/ScrollScreen';
import { Text } from '../../components/Text';
import { TextField } from '../../components/TextField';
import { ExercisePickerModal } from '../trainer/ExercisePickerModal';
import { colors, radius } from '../../theme';

// Aba "Sugestões / Feedback", igual para aluno e personal (mesma do site).
export function FeedbackScreen() {
  const userId = useAuth((s) => s.user?.id);
  const [subject, setSubject] = useState<FeedbackSubject>('SUGGESTION');
  const [message, setMessage] = useState('');
  const [exercise, setExercise] = useState<FeedbackExercise | null>(null);
  const [referenceUrl, setReferenceUrl] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  // Catálogo só é buscado quando o assunto é correção de exercício.
  const exercises = useQuery({
    queryKey: ['feedback', userId, 'exercises'],
    queryFn: () => feedbackApi.listExercises(),
    enabled: subject === 'EXERCISE',
    staleTime: 10 * 60 * 1000,
  });

  const send = useMutation({
    mutationFn: () =>
      feedbackApi.send({
        subject,
        message: message.trim(),
        exerciseId: subject === 'EXERCISE' ? (exercise?.id ?? null) : null,
        referenceUrl: subject === 'EXERCISE' && referenceUrl.trim() ? referenceUrl.trim() : null,
      }),
    onSuccess: () => {
      showToast('Mensagem enviada! Obrigado pelo feedback.');
      setMessage('');
      setExercise(null);
      setReferenceUrl('');
    },
    onError: (err) => showToast(getErrorMessage(err, 'Erro ao enviar mensagem')),
  });

  return (
    <ScrollScreen>
      <PageHeader
        eyebrow="Fale com a gente"
        title="Sugestões / Feedback"
        description="Viu uma animação errada, teve um problema ou tem uma ideia? Conte pra gente: toda mensagem é lida."
      />

      <Card style={styles.card}>
        <View style={styles.field}>
          <Text variant="label">Sobre o que você quer falar?</Text>
          <Chips
            options={FEEDBACK_SUBJECTS}
            value={subject}
            onChange={setSubject}
            label={(value) => FEEDBACK_SUBJECT_LABELS[value]}
          />
        </View>

        {subject === 'EXERCISE' && (
          <View style={styles.field}>
            <Text variant="label">Qual exercício? (opcional)</Text>
            <View style={styles.pickerRow}>
              <Pressable
                onPress={() => setPickerOpen(true)}
                disabled={!exercises.data}
                accessibilityRole="button"
                accessibilityLabel="Escolher exercício"
                style={({ pressed }) => [styles.picker, pressed && styles.pickerPressed]}
              >
                <Dumbbell size={16} color={colors.accent} />
                <Text numberOfLines={1} style={[styles.pickerText, !exercise && styles.placeholder]}>
                  {exercise?.name ?? (exercises.isLoading ? 'Carregando exercícios...' : 'Escolher exercício')}
                </Text>
                <ChevronDown size={16} color={colors.textSecondary} />
              </Pressable>
              {exercise && (
                <Pressable
                  onPress={() => setExercise(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Remover exercício"
                  style={styles.clear}
                >
                  <X size={18} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>
          </View>
        )}

        {subject === 'EXERCISE' && (
          <View>
            <TextField
              label="Vídeo de referência (opcional)"
              value={referenceUrl}
              onChangeText={setReferenceUrl}
              placeholder="https://youtube.com/..."
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={500}
            />
            <Text style={styles.hint}>Link do YouTube, Instagram ou outro site mostrando a execução certa.</Text>
          </View>
        )}

        <View>
          <TextField
            label="Mensagem"
            value={message}
            onChangeText={setMessage}
            placeholder={
              subject === 'EXERCISE'
                ? 'Ex.: na animação o braço sobe demais, a pegada deveria ser pronada...'
                : 'Escreva sua mensagem...'
            }
            multiline
            maxLength={FEEDBACK_MESSAGE_MAX}
            style={styles.textarea}
          />
          <Text style={styles.counter}>
            {message.length}/{FEEDBACK_MESSAGE_MAX}
          </Text>
        </View>

        <Button
          title="Enviar"
          icon={<Send size={16} color={colors.black} />}
          onPress={() => send.mutate()}
          loading={send.isPending}
          disabled={message.trim().length < 5}
        />
      </Card>

      <ExercisePickerModal
        open={pickerOpen}
        options={exercises.data ?? []}
        onClose={() => setPickerOpen(false)}
        onPick={(picked) => {
          setExercise(picked as FeedbackExercise);
          setPickerOpen(false);
        }}
      />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 20 },
  field: { gap: 8 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  picker: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.base,
    paddingHorizontal: 12,
  },
  pickerPressed: { borderColor: colors.accent },
  pickerText: { flex: 1 },
  placeholder: { color: colors.textSecondary },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  textarea: { height: 160, paddingTop: 12, textAlignVertical: 'top' },
  hint: { marginTop: 6, fontSize: 11, color: colors.textSecondary },
  counter: { marginTop: 6, fontSize: 11, textAlign: 'right', color: colors.textSecondary },
});
