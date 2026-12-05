import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, ShieldAlert } from 'lucide-react';
import { getTrainerProfile, type TrainerProfile } from '../api/student';

// Aviso no painel do personal enquanto o CREF não foi verificado.
export function CrefStatusBanner() {
  const [profile, setProfile] = useState<TrainerProfile | null>(null);

  useEffect(() => {
    getTrainerProfile()
      .then(({ trainerProfile }) => setProfile(trainerProfile))
      .catch(() => {});
  }, []);

  if (!profile || profile.crefStatus === 'VERIFIED') return null;

  const rejected = profile.crefStatus === 'REJECTED';
  const inReview = !rejected && profile.hasCrefCard;
  const Icon = rejected ? ShieldAlert : Clock;

  return (
    <Link
      to="/perfil?aba=profissional"
      className={`mt-6 flex items-center gap-3 rounded-xl border px-5 py-4 transition hover:opacity-90 ${
        rejected ? 'border-red-500/40 bg-red-500/10' : 'border-yellow-500/30 bg-yellow-500/10'
      }`}
    >
      <Icon size={20} className={`shrink-0 ${rejected ? 'text-red-400' : 'text-yellow-400'}`} />
      <span className="min-w-0 flex-1 text-sm text-text-primary">
        {rejected
          ? 'Não conseguimos verificar seu CREF. Confira os dados e envie a carteira de novo.'
          : inReview
            ? 'Seu CREF está em análise. Até ser verificado, seu perfil não aparece na busca de personais.'
            : 'Verifique seu CREF enviando uma foto da carteira para aparecer na busca de personais.'}
      </span>
      <ChevronRight size={18} className="shrink-0 text-text-secondary" />
    </Link>
  );
}
