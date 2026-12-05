import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Camera, ImageIcon } from 'lucide-react-native';
import { useAuth } from '../../stores/auth';
import { showToast } from '../../stores/toast';
import { getErrorMessage } from '../../lib/api';
import { pickImage, type PickedImage } from '../../lib/pickImage';
import { updateProfile } from '../../lib/profileApi';
import { brToIso, decimal, formatPhone, isoToBr, maskDate, unformatPhone } from '../../lib/profileFormat';
import { Alert } from '../../components/Alert';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { PageHeader } from '../../components/PageHeader';
import { ScrollScreen } from '../../components/ScrollScreen';
import { Text } from '../../components/Text';
import { TextField } from '../../components/TextField';
import { colors, fonts, radius } from '../../theme';

// Dados pessoais, como a aba "Perfil" do site.
export function EditProfileScreen() {
  const user = useAuth((s) => s.user)!;
  const setUser = useAuth((s) => s.setUser);

  const [avatar, setAvatar] = useState<PickedImage | null>(null);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username ?? '');
  const [phone, setPhone] = useState(formatPhone(user.phone ?? ''));
  const [instagram, setInstagram] = useState(user.instagram ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [weight, setWeight] = useState(user.weight != null ? String(user.weight).replace('.', ',') : '');
  const [height, setHeight] = useState(user.height != null ? String(user.height).replace('.', ',') : '');
  const [birthDate, setBirthDate] = useState(isoToBr(user.birthDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function choosePhoto(source: 'camera' | 'library') {
    const image = await pickImage(source, { square: true });
    if (image) setAvatar(image);
  }

  async function handleSave() {
    setError('');
    if (!name.trim()) return setError('Informe seu nome.');
    if (username && username.replace(/^@/, '').length < 3) return setError('O @username precisa de pelo menos 3 caracteres.');
    const isoBirth = brToIso(birthDate);
    if (isoBirth === null) return setError('Data de nascimento inválida. Use DD/MM/AAAA.');

    setSaving(true);
    try {
      const updated = await updateProfile(
        {
          name: name.trim(),
          username: username.replace(/^@/, '').trim(),
          phone: unformatPhone(phone),
          instagram: instagram.trim(),
          bio: bio.trim(),
          weight: decimal(weight),
          height: decimal(height),
          birthDate: isoBirth,
        },
        avatar,
      );
      await setUser({ ...user, ...updated });
      showToast('Perfil atualizado.');
      router.back();
    } catch (err) {
      setError(getErrorMessage(err, 'Erro ao salvar alterações. Tente novamente.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollScreen>
      <PageHeader title="Editar perfil" onBack={() => router.back()} />

      <Card style={styles.card}>
        <View style={styles.photoRow}>
          {avatar ? (
            <Image source={{ uri: avatar.uri }} style={styles.preview} contentFit="cover" />
          ) : (
            <Avatar name={user.name} url={user.avatarUrl} size={80} />
          )}
          <View style={styles.photoActions}>
            <Text variant="label">Foto de perfil</Text>
            <View style={styles.photoButtons}>
              <PhotoButton icon={<ImageIcon size={16} color={colors.accent} />} label="Galeria" onPress={() => choosePhoto('library')} />
              <PhotoButton icon={<Camera size={16} color={colors.accent} />} label="Câmera" onPress={() => choosePhoto('camera')} />
            </View>
          </View>
        </View>

        <TextField label="Nome" value={name} onChangeText={setName} autoComplete="name" />
        <TextField
          label="Nome de usuário"
          value={username}
          onChangeText={setUsername}
          placeholder="@username"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextField
          label="Telefone"
          value={phone}
          onChangeText={(v) => setPhone(formatPhone(v))}
          placeholder="(11) 91234-5678"
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        <TextField
          label="Instagram"
          value={instagram}
          onChangeText={setInstagram}
          placeholder="@seuinstagram"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextField
          label="Bio"
          value={bio}
          onChangeText={setBio}
          placeholder="Conte um pouco sobre você"
          multiline
          maxLength={500}
          style={styles.bio}
        />
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField label="Peso (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="72,5" />
          </View>
          <View style={styles.flex}>
            <TextField label="Altura (cm)" value={height} onChangeText={setHeight} keyboardType="decimal-pad" placeholder="175" />
          </View>
        </View>
        <TextField
          label="Data de nascimento"
          value={birthDate}
          onChangeText={(v) => setBirthDate(maskDate(v))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
        />
        <Text style={styles.hint}>O e-mail ({user.email}) não pode ser alterado.</Text>

        {error ? <Alert>{error}</Alert> : null}
        <Button title="Salvar" onPress={handleSave} loading={saving} />
      </Card>
    </ScrollScreen>
  );
}

function PhotoButton({ icon, label, onPress }: { icon: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.photoButton, pressed && styles.photoButtonPressed]}
    >
      {icon}
      <Text style={styles.photoButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  preview: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.base },
  photoActions: { flex: 1, gap: 8 },
  photoButtons: { flexDirection: 'row', gap: 8 },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(175,145,80,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  photoButtonPressed: { backgroundColor: 'rgba(175,145,80,0.15)' },
  photoButtonText: { fontFamily: fonts.bodyBold, fontSize: 12, textTransform: 'uppercase', color: colors.accent },
  bio: { height: 100, paddingTop: 12, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  hint: { fontSize: 12, color: colors.textSecondary },
});
