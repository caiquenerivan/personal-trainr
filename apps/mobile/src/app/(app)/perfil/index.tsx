import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { BadgeCheck, ChevronRight, KeyRound, UserPen, type LucideIcon } from 'lucide-react-native';
import { useAuth } from '../../../stores/auth';
import { ROLE_LABELS } from '../../../lib/menu';
import { useTrainerProfile } from '../../../hooks/useTrainerData';
import { Avatar } from '../../../components/Avatar';
import { Button } from '../../../components/Button';
import { Screen } from '../../../components/Screen';
import { Text } from '../../../components/Text';
import { DeleteAccountModal } from '../../../features/account/DeleteAccountModal';
import { ReminderSettings } from '../../../features/account/ReminderSettings';
import { PlanCard } from '../../../features/account/PlanCard';
import { InviteLinkCard } from '../../../features/trainer/InviteLinkCard';
import { colors, fonts, radius } from '../../../theme';

const CREF_LABELS = {
  VERIFIED: { text: 'Verificado', color: colors.success },
  PENDING: { text: 'Pendente', color: colors.warning },
  REJECTED: { text: 'Não verificado', color: colors.danger },
} as const;

export default function PerfilScreen() {
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const [deleting, setDeleting] = useState(false);
  if (!user) return null;
  const isTrainer = user.role === 'TRAINER';

  return (
    <Screen>
      <Text variant="title">Perfil</Text>
      <View style={styles.card}>
        <Avatar name={user.name} url={user.avatarUrl} size={64} />
        <View style={styles.info}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.secondary}>{user.email}</Text>
          {user.username ? <Text style={styles.secondary}>@{user.username}</Text> : null}
          <Text variant="label" style={styles.role}>
            {ROLE_LABELS[user.role]}
          </Text>
        </View>
      </View>

      <View style={styles.menu}>
        <MenuRow icon={UserPen} label="Editar perfil" hint="Foto, nome, contato, peso e altura" href="/perfil/editar" />
        {isTrainer && <ProfessionalRow />}
        <MenuRow icon={KeyRound} label="Alterar senha" href="/perfil/senha" last />
      </View>

      <InviteLinkCard />
      <PlanCard />
      <ReminderSettings />
      <Button title="Sair" onPress={signOut} />
      <Pressable onPress={() => setDeleting(true)} style={styles.delete} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.deleteText}>Excluir conta</Text>
      </Pressable>
      <DeleteAccountModal open={deleting} onClose={() => setDeleting(false)} />
    </Screen>
  );
}

function ProfessionalRow() {
  const { data } = useTrainerProfile();
  const status = data ? CREF_LABELS[data.crefStatus] : null;
  return (
    <MenuRow
      icon={BadgeCheck}
      label="Informações profissionais"
      hint={data ? `CREF ${data.cref}` : 'CREF, especialidades e site'}
      badge={status ?? undefined}
      href="/perfil/profissional"
    />
  );
}

function MenuRow({
  icon: Icon,
  label,
  hint,
  badge,
  href,
  last,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  badge?: { text: string; color: string };
  href: Href;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && styles.rowPressed]}
    >
      <Icon size={20} color={colors.accent} />
      <View style={styles.rowTexts}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {badge && <Text style={[styles.badge, { color: badge.color }]}>{badge.text}</Text>}
      <ChevronRight size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.card,
    padding: 20,
  },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 16 },
  secondary: { color: colors.textSecondary },
  role: { color: colors.accentLight, marginTop: 4 },
  menu: {
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  rowPressed: { backgroundColor: 'rgba(175,145,80,0.08)' },
  rowTexts: { flex: 1, gap: 2 },
  rowLabel: { fontFamily: fonts.bodyBold, fontSize: 14 },
  rowHint: { fontSize: 12, color: colors.textSecondary },
  badge: { fontFamily: fonts.bodyBold, fontSize: 11, textTransform: 'uppercase' },
  delete: { alignSelf: 'center', paddingVertical: 12 },
  deleteText: { fontSize: 13, color: colors.danger, textDecorationLine: 'underline' },
});
