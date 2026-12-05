import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BadgeCheck, Camera, Clock, ImageIcon, ShieldAlert } from 'lucide-react-native';
import type { TrainerProfile } from '@personaltrainr/shared';
import { useSetTrainerProfile, useTrainerProfile } from '../../hooks/useTrainerData';
import { showToast } from '../../stores/toast';
import { getErrorMessage } from '../../lib/api';
import { pickImage } from '../../lib/pickImage';
import { updateTrainerProfile, uploadCrefCard } from '../../lib/profileApi';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Chips } from '../../components/Chips';
import { PageHeader } from '../../components/PageHeader';
import { ScrollScreen } from '../../components/ScrollScreen';
import { Text } from '../../components/Text';
import { TextField } from '../../components/TextField';
import { colors, fonts, radius } from '../../theme';

const UF_OPTIONS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

// Informações profissionais e verificação do CREF, como a aba
// "Profissional" do site.
export function ProfessionalScreen() {
  const { data: profile, isPending, refetch, isRefetching } = useTrainerProfile();
  const setProfile = useSetTrainerProfile();

  return (
    <ScrollScreen onRefresh={() => void refetch()} refreshing={isRefetching}>
      <PageHeader title="Informações profissionais" onBack={() => router.back()} />

      {isPending ? (
        <Text style={styles.muted}>Carregando...</Text>
      ) : (
        <>
          {profile && <CrefVerificationCard profile={profile} onUpdated={setProfile} />}
          {/* a key recria o formulário quando o servidor ajusta o CREF (ex.: 12345-G -> 012345-G/SP) */}
          <ProfessionalForm key={profile ? `${profile.cref}|${profile.crefState}` : 'novo'} profile={profile ?? null} onSaved={setProfile} />
        </>
      )}
    </ScrollScreen>
  );
}

function ProfessionalForm({ profile, onSaved }: { profile: TrainerProfile | null; onSaved: (p: TrainerProfile) => void }) {
  const [cref, setCref] = useState(profile?.cref ?? '');
  const [crefState, setCrefState] = useState<string | null>(profile?.crefState ?? null);
  const [crefCity, setCrefCity] = useState(profile?.crefCity ?? '');
  const [experience, setExperience] = useState(profile?.experienceYears != null ? String(profile.experienceYears) : '');
  const [specialties, setSpecialties] = useState(profile?.specialties ?? '');
  const [website, setWebsite] = useState(profile?.website ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    setError('');
    if (!cref.trim() || !crefState || !crefCity.trim()) return setError('Preencha o CREF, a UF e a cidade do registro.');
    setSaving(true);
    try {
      const updated = await updateTrainerProfile({
        cref: cref.trim(),
        crefState,
        crefCity: crefCity.trim(),
        experienceYears: experience ? parseInt(experience, 10) : null,
        specialties: specialties.trim() || null,
        website: website.trim() || null,
      });
      showToast(
        profile?.crefStatus === 'VERIFIED' && updated.crefStatus === 'PENDING'
          ? 'Salvo. O CREF mudou e precisa ser verificado de novo.'
          : 'Informações profissionais salvas.',
      );
      onSaved(updated);
    } catch (err) {
      setError(getErrorMessage(err, 'Erro ao salvar. Tente novamente.'));
    }
    setSaving(false);
  }

  return (
    <Card style={styles.card}>
      <TextField
        label="Registro CREF"
        value={cref}
        onChangeText={setCref}
        placeholder="012345-G"
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <View style={styles.field}>
        <Text variant="label">UF do registro</Text>
        <Chips options={UF_OPTIONS} value={crefState as (typeof UF_OPTIONS)[number] | null} onChange={setCrefState} scroll />
      </View>
      <TextField label="Cidade do registro" value={crefCity} onChangeText={setCrefCity} placeholder="São Paulo" />
      <TextField
        label="Anos de experiência"
        value={experience}
        onChangeText={(v) => setExperience(v.replace(/\D/g, '').slice(0, 2))}
        keyboardType="number-pad"
        placeholder="5"
      />
      <TextField label="Especialidades" value={specialties} onChangeText={setSpecialties} placeholder="Hipertrofia, Emagrecimento" />
      <TextField
        label="Site"
        value={website}
        onChangeText={setWebsite}
        placeholder="https://"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Text style={styles.hint}>
        Use o número da sua carteira e a UF do conselho que a emitiu. Mudar o CREF ou a UF pede uma nova verificação.
      </Text>
      {error ? <Alert>{error}</Alert> : null}
      <Button title="Salvar" onPress={handleSave} loading={saving} />
    </Card>
  );
}

// Situação da verificação e envio da foto da carteira (câmera ou galeria).
function CrefVerificationCard({ profile, onUpdated }: { profile: TrainerProfile; onUpdated: (p: TrainerProfile) => void }) {
  const [sending, setSending] = useState(false);

  async function send(source: 'camera' | 'library') {
    const image = await pickImage(source);
    if (!image) return;
    setSending(true);
    try {
      onUpdated(await uploadCrefCard(image));
      showToast('Foto enviada. Vamos conferir e avisar por e-mail.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Não foi possível enviar a foto. Tente de novo.'));
    } finally {
      setSending(false);
    }
  }

  if (profile.crefStatus === 'VERIFIED') {
    return (
      <View style={[styles.status, styles.verified]}>
        <BadgeCheck size={22} color={colors.success} />
        <View style={styles.statusTexts}>
          <Text style={[styles.statusTitle, { color: colors.success }]}>CREF verificado</Text>
          <Text style={styles.statusBody}>
            Conferimos seu registro {profile.cref}. Seu perfil aparece na busca de personais com o selo de verificado.
          </Text>
        </View>
      </View>
    );
  }

  const rejected = profile.crefStatus === 'REJECTED';
  const inReview = !rejected && profile.hasCrefCard;
  const tone = rejected ? colors.danger : colors.warning;

  return (
    <View style={[styles.status, rejected ? styles.rejected : styles.pending]}>
      {rejected ? <ShieldAlert size={22} color={tone} /> : <Clock size={22} color={tone} />}
      <View style={styles.statusTexts}>
        <Text style={[styles.statusTitle, { color: tone }]}>
          {rejected ? 'CREF não verificado' : inReview ? 'CREF em análise' : 'Verifique seu CREF'}
        </Text>
        {rejected && profile.crefRejectionReason ? (
          <Text style={styles.reason}>Motivo: {profile.crefRejectionReason}</Text>
        ) : null}
        <Text style={styles.statusBody}>
          {rejected
            ? 'Confira o número e a UF abaixo e envie de novo uma foto da carteira.'
            : inReview
              ? 'Recebemos a foto da sua carteira. Vamos conferir no cadastro do CONFEF e avisar por e-mail.'
              : 'Envie uma foto da frente da sua carteira do CREF. Conferimos no cadastro do CONFEF e sua conta ganha o selo de verificado.'}
        </Text>
        <Text style={styles.statusBody}>
          Até lá você usa tudo normalmente, mas seu perfil não aparece na busca de personais: os alunos entram pelo seu link de
          convite.
        </Text>
        <View style={styles.sendRow}>
          <View style={styles.flex}>
            <Button
              title={inReview ? 'Nova foto' : 'Tirar foto'}
              onPress={() => send('camera')}
              loading={sending}
              icon={<Camera size={16} color={colors.black} />}
            />
          </View>
          <View style={styles.flex}>
            <Button
              title="Galeria"
              variant="outline"
              onPress={() => send('library')}
              disabled={sending}
              icon={<ImageIcon size={16} color={colors.textPrimary} />}
            />
          </View>
        </View>
        <Text style={styles.small}>A foto só é vista pela equipe e é apagada depois da análise.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.textSecondary },
  card: { gap: 16 },
  field: { gap: 8 },
  hint: { fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  status: { flexDirection: 'row', gap: 12, borderRadius: radius['2xl'], borderWidth: 1, padding: 16 },
  verified: { borderColor: 'rgba(74,222,128,0.3)', backgroundColor: 'rgba(74,222,128,0.1)' },
  pending: { borderColor: 'rgba(250,204,21,0.3)', backgroundColor: 'rgba(250,204,21,0.1)' },
  rejected: { borderColor: 'rgba(248,113,113,0.4)', backgroundColor: 'rgba(248,113,113,0.1)' },
  statusTexts: { flex: 1, gap: 6 },
  statusTitle: { fontFamily: fonts.bodyBold, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 },
  statusBody: { fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  reason: { fontSize: 13 },
  sendRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  flex: { flex: 1 },
  small: { fontSize: 11, color: colors.textSecondary },
});
