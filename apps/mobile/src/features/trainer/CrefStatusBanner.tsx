import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Clock, ShieldAlert } from 'lucide-react-native';
import { useTrainerProfile } from '../../hooks/useTrainerData';
import { Text } from '../../components/Text';
import { colors, fonts, radius } from '../../theme';

// Aviso no painel do personal enquanto o CREF não foi verificado; abre as
// informações profissionais, onde vai a foto da carteira.
export function CrefStatusBanner() {
  const { data: profile } = useTrainerProfile();
  if (!profile || profile.crefStatus === 'VERIFIED') return null;

  const rejected = profile.crefStatus === 'REJECTED';
  const inReview = !rejected && profile.hasCrefCard;
  const tone = rejected ? colors.danger : colors.warning;
  const Icon = rejected ? ShieldAlert : Clock;

  return (
    <Pressable
      onPress={() => router.push('/perfil/profissional')}
      accessibilityRole="button"
      style={({ pressed }) => [styles.banner, rejected ? styles.rejected : styles.pending, pressed && styles.pressed]}
    >
      <Icon size={20} color={tone} />
      <View style={styles.texts}>
        <Text style={[styles.title, { color: tone }]}>
          {rejected ? 'CREF não verificado' : inReview ? 'CREF em análise' : 'Verifique seu CREF'}
        </Text>
        <Text style={styles.body}>
          {rejected
            ? `${profile.crefRejectionReason ? `Motivo: ${profile.crefRejectionReason}. ` : ''}Confira os dados e envie a carteira de novo.`
            : inReview
              ? 'Até ser verificado, seu perfil não aparece na busca de personais. Os alunos entram pelo seu link de convite.'
              : 'Envie uma foto da carteira do CREF para aparecer na busca de personais.'}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  pending: { borderColor: 'rgba(250,204,21,0.3)', backgroundColor: 'rgba(250,204,21,0.1)' },
  rejected: { borderColor: 'rgba(248,113,113,0.4)', backgroundColor: 'rgba(248,113,113,0.1)' },
  pressed: { opacity: 0.85 },
  texts: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodyBold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  body: { fontSize: 12, lineHeight: 17, color: colors.textSecondary },
});
