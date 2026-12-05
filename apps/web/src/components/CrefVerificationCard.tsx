import { useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { BadgeCheck, Clock, ShieldAlert, Upload } from 'lucide-react';
import { uploadCrefCard, type TrainerProfile } from '../api/student';

const MAX_BYTES = 5 * 1024 * 1024;

type Props = {
  profile: TrainerProfile;
  onUpdated: (profile: TrainerProfile) => void;
};

// Situação da verificação do CREF e envio da foto da carteira. Enquanto não
// é verificado, o personal usa tudo, mas só recebe alunos pelo link de convite.
export function CrefVerificationCard({ profile, onUpdated }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError('');
    if (file.size > MAX_BYTES) {
      setError('A foto passa de 5 MB. Tire outra com menos resolução.');
      return;
    }
    setSending(true);
    try {
      const { trainerProfile } = await uploadCrefCard(file);
      onUpdated(trainerProfile);
    } catch (err) {
      const msg = err instanceof AxiosError ? String(err.response?.data?.message ?? '') : '';
      setError(msg || 'Não foi possível enviar a foto. Tente de novo.');
    } finally {
      setSending(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  if (profile.crefStatus === 'VERIFIED') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-green-500/30 bg-green-500/10 p-5">
        <BadgeCheck size={22} className="mt-0.5 shrink-0 text-green-400" />
        <div>
          <p className="font-body text-sm font-bold uppercase tracking-wide text-green-400">CREF verificado</p>
          <p className="mt-1 text-xs text-text-secondary">
            Conferimos seu registro {profile.cref}. Seu perfil aparece na busca de personais com o selo de verificado.
          </p>
        </div>
      </div>
    );
  }

  const rejected = profile.crefStatus === 'REJECTED';
  const inReview = !rejected && profile.hasCrefCard;

  return (
    <div
      className={`rounded-2xl border p-5 ${
        rejected ? 'border-red-500/40 bg-red-500/10' : 'border-yellow-500/30 bg-yellow-500/10'
      }`}
    >
      <div className="flex items-start gap-3">
        {rejected ? (
          <ShieldAlert size={22} className="mt-0.5 shrink-0 text-red-400" />
        ) : (
          <Clock size={22} className="mt-0.5 shrink-0 text-yellow-400" />
        )}
        <div className="min-w-0 flex-1">
          <p
            className={`font-body text-sm font-bold uppercase tracking-wide ${
              rejected ? 'text-red-400' : 'text-yellow-400'
            }`}
          >
            {rejected ? 'CREF não verificado' : inReview ? 'CREF em análise' : 'Verifique seu CREF'}
          </p>

          {rejected && profile.crefRejectionReason && (
            <p className="mt-1 text-sm text-text-primary">Motivo: {profile.crefRejectionReason}</p>
          )}

          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            {rejected
              ? 'Confira o número e a UF abaixo e envie de novo uma foto da carteira.'
              : inReview
                ? `Recebemos a foto da sua carteira${
                    profile.crefSubmittedAt ? ` em ${new Date(profile.crefSubmittedAt).toLocaleDateString('pt-BR')}` : ''
                  }. Vamos conferir no cadastro do CONFEF e avisar por e-mail.`
                : 'Envie uma foto da frente da sua carteira do CREF. Conferimos o registro no cadastro do CONFEF e sua conta ganha o selo de verificado.'}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-text-secondary">
            Até lá você usa tudo normalmente, mas seu perfil não aparece na busca de personais: os alunos entram pelo seu
            link de convite.
          </p>

          {error && <p className="mt-3 text-xs text-red-400">{error}</p>}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={sending}
            onClick={() => inputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-body text-xs font-bold uppercase text-black transition hover:opacity-90 disabled:cursor-wait disabled:opacity-50"
          >
            <Upload size={14} />
            {sending ? 'Enviando...' : inReview ? 'Enviar outra foto' : 'Enviar foto da carteira'}
          </button>
          <p className="mt-2 text-[11px] text-text-secondary">
            JPG, PNG ou WEBP até 5 MB. A foto só é vista pela equipe e é apagada depois da análise.
          </p>
        </div>
      </div>
    </div>
  );
}
