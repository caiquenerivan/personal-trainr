import { useState } from 'react';
import { AxiosError } from 'axios';
import { StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { showToast } from '../../stores/toast';
import { getErrorMessage } from '../../lib/api';
import { changePassword } from '../../lib/profileApi';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { PageHeader } from '../../components/PageHeader';
import { ScrollScreen } from '../../components/ScrollScreen';
import { Text } from '../../components/Text';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme';

// Troca de senha, como a aba "Conta" do site.
export function ChangePasswordScreen() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    setError('');
    if (!current || !next) return setError('Preencha a senha atual e a nova.');
    if (next.length < 8 || !/[a-zA-Z]/.test(next) || !/[0-9]/.test(next)) {
      return setError('A nova senha precisa de pelo menos 8 caracteres, com letras e números.');
    }
    if (next !== confirm) return setError('A nova senha e a confirmação não coincidem.');

    setSaving(true);
    try {
      await changePassword(current, next);
      showToast('Senha alterada.');
      router.back();
    } catch (err) {
      // o servidor responde 401 em inglês para senha atual errada
      setError(
        err instanceof AxiosError && err.response?.status === 401
          ? 'Senha atual incorreta.'
          : getErrorMessage(err, 'Erro ao alterar a senha. Tente novamente.'),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollScreen>
      <PageHeader title="Alterar senha" onBack={() => router.back()} />
      <Card style={styles.card}>
        <TextField label="Senha atual" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" />
        <TextField label="Nova senha" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" />
        <TextField label="Confirmar nova senha" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" />
        <Text style={styles.hint}>Mínimo de 8 caracteres, com pelo menos uma letra e um número.</Text>
        {error ? <Alert>{error}</Alert> : null}
        <Button title="Alterar senha" onPress={handleSave} loading={saving} />
      </Card>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  hint: { fontSize: 12, color: colors.textSecondary },
});
