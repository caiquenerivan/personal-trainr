import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import {
  Camera,
  User,
  Lock,
  Mail,
  Phone,
  AtSign,
  Quote,
  Eye,
  EyeOff,
  Scale,
  Ruler,
  BadgeCheck,
  MapPin,
  Globe,
  Award,
  Briefcase,
  CreditCard,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { DateInput } from '../components/DateInput';
import { updateProfile, changePassword, getTrainerProfile, updateTrainerProfile, type TrainerProfile } from '../api/student';
import { CrefVerificationCard } from '../components/CrefVerificationCard';
import { getTrainerRating } from '../api/connections';
import { getSubscription, checkout, SubscriptionData, PlanTier } from '../api/billing';
import { StarRating } from '../components/StarRating';
import { InviteLinkCard } from '../components/InviteLinkCard';
import { formatPhone, unformatPhone } from '../utils/phone';
import { formatDateUTC } from '../utils/date';

const UF_OPTIONS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

const PLAN_DETAILS: Record<PlanTier, { label: string; price: string; limitLabel: string; features: string[] }> = {
  FREE: {
    label: 'Grátis',
    price: 'R$ 0',
    limitLabel: 'até 3 alunos',
    features: ['Rotinas de treino', 'Acompanhamento básico'],
  },
  PRO: {
    label: 'Pro',
    price: 'R$ 39,90/mês',
    limitLabel: 'até 20 alunos',
    features: ['Tudo do Grátis', 'Dashboard de aderência', 'Avaliação por estrelas'],
  },
  UNLIMITED: {
    label: 'Ilimitado',
    price: 'R$ 89,90/mês',
    limitLabel: 'alunos ilimitados',
    features: ['Tudo do Pro', 'Sem limite de alunos'],
  },
};

type ProfileData = {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
  phone?: string | null;
  username?: string | null;
  bio?: string | null;
  instagram?: string | null;
  weight?: number | null;
  height?: number | null;
  birthDate?: string | null;
};

type ActiveTab = 'perfil' | 'profissional' | 'assinatura' | 'conta';

export function TrainerPerfilPage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [instagram, setInstagram] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountSuccess, setAccountSuccess] = useState(false);
  const [accountError, setAccountError] = useState('');

  const [cref, setCref] = useState('');
  const [crefState, setCrefState] = useState('');
  const [crefCity, setCrefCity] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [specialties, setSpecialties] = useState('');
  const [website, setWebsite] = useState('');
  const [loadingProfessional, setLoadingProfessional] = useState(false);
  const [savingProfessional, setSavingProfessional] = useState(false);
  const [professionalSuccess, setProfessionalSuccess] = useState(false);
  const [professionalError, setProfessionalError] = useState('');

  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [ratingCount, setRatingCount] = useState(0);

  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<PlanTier | null>(null);
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // ?aba=profissional abre direto na verificação do CREF (link do painel)
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    const aba = new URLSearchParams(window.location.search).get('aba');
    return aba === 'profissional' || aba === 'assinatura' || aba === 'conta' ? aba : 'perfil';
  });
  const [crefProfile, setCrefProfile] = useState<TrainerProfile | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const raw = window.localStorage.getItem('personaltrainr.user');
    if (!raw) return;
    let user: ProfileData;
    try {
      user = JSON.parse(raw);
    } catch {
      return;
    }
    setProfile(user);
    setName(user.name ?? '');
    setUsername(user.username ?? '');
    setPhone(formatPhone(user.phone ?? ''));
    setBio(user.bio ?? '');
    setInstagram(user.instagram ?? '');
    setWeight(user.weight != null ? String(user.weight) : '');
    setHeight(user.height != null ? String(user.height) : '');
    setBirthDate(user.birthDate ? user.birthDate.substring(0, 10) : '');

    if (user.role === 'TRAINER') {
      setLoadingProfessional(true);
      getTrainerProfile()
        .then(({ trainerProfile }) => {
          if (!trainerProfile) return;
          setCrefProfile(trainerProfile);
          setCref(trainerProfile.cref ?? '');
          setCrefState(trainerProfile.crefState ?? '');
          setCrefCity(trainerProfile.crefCity ?? '');
          setExperienceYears(trainerProfile.experienceYears != null ? String(trainerProfile.experienceYears) : '');
          setSpecialties(trainerProfile.specialties ?? '');
          setWebsite(trainerProfile.website ?? '');
        })
        .finally(() => setLoadingProfessional(false));

      getTrainerRating(user.id)
        .then(({ average, count }) => {
          setAvgRating(average);
          setRatingCount(count);
        })
        .catch(() => {});

      getSubscription()
        .then(({ subscription }) => setSubscription(subscription))
        .catch(() => {});
    }
  }, []);

  async function handleCheckout(plan: PlanTier) {
    if (plan === 'FREE') return;
    setCheckoutError('');

    if (!cpfCnpj.trim()) {
      setCheckoutPlan(plan);
      return;
    }

    setCheckoutLoading(true);
    try {
      const { checkoutUrl } = await checkout(plan, cpfCnpj);
      window.location.href = checkoutUrl;
    } catch (err: unknown) {
      const msg =
        err instanceof AxiosError
          ? String(err.response?.data?.message ?? '')
          : '';
      setCheckoutError(msg || 'Erro ao iniciar pagamento. Tente novamente.');
      setCheckoutLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedFile) {
      setPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
  }

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSuccess(false);
    setProfileError('');

    try {
      const result = await updateProfile({
        name: name || undefined,
        avatarFile: selectedFile,
        phone: phone ? unformatPhone(phone) : null,
        username: username || null,
        bio: bio || null,
        instagram: instagram || null,
        weight: weight ? parseFloat(weight) : null,
        height: height ? parseFloat(height) : null,
        birthDate: birthDate || null,
      });

      const updated = result.user;
      window.localStorage.setItem('personaltrainr.user', JSON.stringify(updated));
      setProfile(updated);
      setPhone(formatPhone(updated.phone ?? ''));
      setSelectedFile(null);
      setProfileSuccess(true);
    } catch (err: unknown) {
      const msg =
        err instanceof AxiosError
          ? String(err.response?.data?.message ?? '')
          : '';
      setProfileError(msg || 'Erro ao salvar alterações. Tente novamente.');
    } finally {
      setSavingProfile(false);
    }
  }

  function handleCancelProfile() {
    if (!profile) return;
    setName(profile.name ?? '');
    setUsername(profile.username ?? '');
    setPhone(formatPhone(profile.phone ?? ''));
    setBio(profile.bio ?? '');
    setInstagram(profile.instagram ?? '');
    setWeight(profile.weight != null ? String(profile.weight) : '');
    setHeight(profile.height != null ? String(profile.height) : '');
    setBirthDate(profile.birthDate ? profile.birthDate.substring(0, 10) : '');
    setSelectedFile(null);
    setProfileSuccess(false);
    setProfileError('');
  }

  async function handleProfessionalSubmit(e: FormEvent) {
    e.preventDefault();
    setSavingProfessional(true);
    setProfessionalSuccess(false);
    setProfessionalError('');

    try {
      const { trainerProfile } = await updateTrainerProfile({
        cref,
        crefState,
        crefCity,
        experienceYears: experienceYears ? parseInt(experienceYears, 10) : null,
        specialties: specialties || null,
        website: website || null,
      });
      setCrefProfile(trainerProfile);
      setCref(trainerProfile.cref ?? '');
      setCrefState(trainerProfile.crefState ?? '');
      setCrefCity(trainerProfile.crefCity ?? '');
      setExperienceYears(trainerProfile.experienceYears != null ? String(trainerProfile.experienceYears) : '');
      setSpecialties(trainerProfile.specialties ?? '');
      setWebsite(trainerProfile.website ?? '');
      setProfessionalSuccess(true);
    } catch (err: unknown) {
      const msg =
        err instanceof AxiosError
          ? String(err.response?.data?.message ?? '')
          : '';
      setProfessionalError(msg || 'Erro ao salvar informações profissionais. Tente novamente.');
    } finally {
      setSavingProfessional(false);
    }
  }

  async function handleAccountSubmit(e: FormEvent) {
    e.preventDefault();
    setAccountSuccess(false);
    setAccountError('');

    if (newPassword !== confirmPassword) {
      setAccountError('A Nova Senha e a Confirmação não coincidem.');
      return;
    }

    if (newPassword.length < 6) {
      setAccountError('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }

    setSavingAccount(true);

    try {
      await changePassword(currentPassword, newPassword);
      setAccountSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      if (msg === 'Current password is incorrect') {
        setAccountError('Senha atual incorreta.');
      } else {
        setAccountError('Erro ao alterar a senha. Tente novamente.');
      }
    } finally {
      setSavingAccount(false);
    }
  }

  function handleCancelAccount() {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setAccountSuccess(false);
    setAccountError('');
  }

  if (!profile) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-8">
        <p className="font-body text-text-secondary animate-pulse">Carregando perfil...</p>
      </section>
    );
  }

  const displayUrl = preview ?? profile.avatarUrl ?? null;
  const passwordMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <section className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="block text-[10px] uppercase tracking-[0.2em] font-bold text-accent mb-1">
          CONTAS
        </span>
        <h1 className="font-title text-3xl sm:text-4xl uppercase tracking-wider text-text-primary">
          MEU PERFIL
        </h1>
        <p className="mt-2 font-body text-sm text-text-secondary leading-relaxed">
          Gerencie seus dados pessoais e preferências da conta.
        </p>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card p-6 md:p-8 shadow-xl shadow-black/30 hover:shadow-[0_0_25px_rgba(175,145,80,0.3)] transition-all duration-300">
        <div className="flex flex-col md:flex-row gap-6 md:gap-10">
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              {displayUrl ? (
                <img
                  src={displayUrl}
                  alt={`Foto de ${profile.name}`}
                  loading="lazy"
                  className="h-28 w-28 rounded-full object-cover border-2 border-accent/40 shadow-lg"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-base text-4xl font-bold uppercase text-accent border-2 border-accent/20">
                  {profile.name.charAt(0)}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-black shadow-md transition hover:opacity-90 active:scale-95"
              >
                <Camera size={16} />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            {selectedFile && (
              <span className="text-[10px] text-accent font-bold uppercase tracking-wider">
                Nova foto selecionada
              </span>
            )}
          </div>

          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4">
            <div className="col-span-2 sm:col-span-3 lg:col-span-4 mb-1">
              <h2 className="font-title text-xl uppercase tracking-wide text-text-primary">
                {profile.name}
              </h2>
              <span className="text-[10px] uppercase font-bold text-accent tracking-widest">
                Personal Trainer
              </span>
              <div className="mt-1.5 flex items-center gap-2">
                <StarRating value={avgRating ?? 0} readOnly size={16} />
                <span className="font-body text-xs text-text-secondary">
                  {avgRating != null ? `${avgRating.toFixed(2)} (${ratingCount} avaliações)` : 'Sem avaliações ainda'}
                </span>
              </div>
              {profile.bio && (
                <p className="mt-2 font-body text-sm leading-relaxed text-text-secondary line-clamp-2">
                  {profile.bio}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <AtSign size={14} className="text-accent shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] uppercase font-bold text-text-secondary tracking-wider">Username</span>
                <span className="font-body text-sm text-text-primary truncate block">{profile.username ? `@${profile.username}` : '—'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Mail size={14} className="text-accent shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] uppercase font-bold text-text-secondary tracking-wider">Email</span>
                <span className="font-body text-sm text-text-primary truncate block">{profile.email}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Phone size={14} className="text-accent shrink-0" />
              <div>
                <span className="block text-[9px] uppercase font-bold text-text-secondary tracking-wider">Telefone</span>
                <span className="font-body text-sm text-text-primary">{profile.phone ? formatPhone(profile.phone) : '—'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <AtSign size={14} className="text-accent shrink-0" />
              <div className="min-w-0">
                <span className="block text-[9px] uppercase font-bold text-text-secondary tracking-wider">Instagram</span>
                <span className="font-body text-sm text-text-primary truncate block">{profile.instagram ? `@${profile.instagram.replace('@', '')}` : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <InviteLinkCard username={profile.username} />

      <div className="flex gap-1 rounded-xl bg-black/20 border border-border/20 p-1 max-w-xl flex-wrap">
        <button
          type="button"
          onClick={() => setActiveTab('perfil')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-body text-xs font-bold uppercase tracking-wider transition active:scale-95 ${
            activeTab === 'perfil'
              ? 'bg-accent text-black shadow'
              : 'text-text-secondary hover:text-text-primary hover:bg-base/30'
          }`}
        >
          <User size={14} />
          Perfil
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profissional')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-body text-xs font-bold uppercase tracking-wider transition active:scale-95 ${
            activeTab === 'profissional'
              ? 'bg-accent text-black shadow'
              : 'text-text-secondary hover:text-text-primary hover:bg-base/30'
          }`}
        >
          <BadgeCheck size={14} />
          Profissional
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('assinatura')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-body text-xs font-bold uppercase tracking-wider transition active:scale-95 ${
            activeTab === 'assinatura'
              ? 'bg-accent text-black shadow'
              : 'text-text-secondary hover:text-text-primary hover:bg-base/30'
          }`}
        >
          <CreditCard size={14} />
          Assinatura
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('conta')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-body text-xs font-bold uppercase tracking-wider transition active:scale-95 ${
            activeTab === 'conta'
              ? 'bg-accent text-black shadow'
              : 'text-text-secondary hover:text-text-primary hover:bg-base/30'
          }`}
        >
          <Lock size={14} />
          Conta
        </button>
      </div>

      {activeTab === 'perfil' && (
        <form
          onSubmit={handleProfileSubmit}
          className="rounded-2xl border border-border/60 bg-card p-6 md:p-8 max-w-2xl animate-fade-in shadow-xl shadow-black/30 hover:shadow-[0_0_25px_rgba(175,145,80,0.3)] transition-all duration-300"
        >
          <h3 className="font-title text-lg uppercase tracking-wide text-text-primary mb-1">
            INFORMAÇÕES PESSOAIS
          </h3>
          <p className="text-xs text-text-secondary mb-6">
            Atualize suas informações de perfil.
          </p>

          <div className="space-y-5">
            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Nome Completo</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                className="w-full rounded-lg border border-border bg-base p-3 text-text-primary font-body text-sm outline-none focus:border-accent transition"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Nome de Usuário</span>
              <div className="relative">
                <AtSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s/g, '').toLowerCase())}
                  placeholder="@username"
                  className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Bio</span>
              <div className="relative">
                <Quote size={16} className="absolute left-3 top-3 text-accent" />
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Conte um pouco sobre você..."
                  rows={4}
                  className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-body text-sm outline-none focus:border-accent transition resize-none"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Telefone (WhatsApp)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                placeholder="(11) 99999-9999"
                maxLength={16}
                className="w-full rounded-lg border border-border bg-base p-3 text-text-primary font-body text-sm outline-none focus:border-accent transition"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Instagram</span>
              <div className="relative">
                <AtSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value.replace(/\s/g, ''))}
                  placeholder="@instagram"
                  className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                />
              </div>
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Peso (kg)</span>
                <div className="relative">
                  <Scale size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="Ex: 80"
                    className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-number text-sm outline-none focus:border-accent transition"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Altura (cm)</span>
                <div className="relative">
                  <Ruler size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="Ex: 175"
                    className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-number text-sm outline-none focus:border-accent transition"
                  />
                </div>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Data de Nascimento</span>
              <DateInput value={birthDate} onChange={setBirthDate} />
            </label>
          </div>

          {profileSuccess && (
            <p role="status" className="mt-5 rounded-lg border border-green-500/30 bg-green-900/10 px-4 py-3 text-sm text-green-400">
              Perfil atualizado com sucesso.
            </p>
          )}

          {profileError && (
            <p role="alert" className="mt-5 rounded-lg border border-border px-4 py-3 text-sm text-accent">
              {profileError}
            </p>
          )}

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={handleCancelProfile}
              className="flex-1 rounded-lg border border-border bg-base px-5 py-3 font-body text-xs font-bold uppercase text-text-secondary transition hover:text-text-primary hover:border-text-secondary active:scale-98"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="flex-1 rounded-lg bg-accent px-5 py-3 font-body text-xs font-bold uppercase text-black transition hover:opacity-90 active:scale-98 disabled:opacity-50 disabled:cursor-wait"
            >
              {savingProfile ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'profissional' && (
        <div className="max-w-2xl space-y-6">
        {crefProfile && <CrefVerificationCard profile={crefProfile} onUpdated={setCrefProfile} />}
        <form
          onSubmit={handleProfessionalSubmit}
          className="rounded-2xl border border-border/60 bg-card p-6 md:p-8 max-w-2xl animate-fade-in shadow-xl shadow-black/30 hover:shadow-[0_0_25px_rgba(175,145,80,0.3)] transition-all duration-300"
        >
          <h3 className="font-title text-lg uppercase tracking-wide text-text-primary mb-1">
            INFORMAÇÕES PROFISSIONAIS
          </h3>
          <p className="text-xs text-text-secondary mb-6">
            Dados usados para validar seu registro profissional junto aos alunos.
          </p>

          {loadingProfessional ? (
            <p className="font-body text-sm text-text-secondary animate-pulse">Carregando...</p>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <label className="col-span-2 block space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Registro CREF</span>
                  <div className="relative">
                    <BadgeCheck size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                    <input
                      type="text"
                      value={cref}
                      onChange={(e) => setCref(e.target.value)}
                      placeholder="Ex: 012345-G/SP"
                      required
                      className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">UF</span>
                  <select
                    value={crefState}
                    onChange={(e) => setCrefState(e.target.value)}
                    required
                    className="w-full rounded-lg border border-border bg-base p-3 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                  >
                    <option value="" disabled>—</option>
                    {UF_OPTIONS.map((uf) => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Cidade do registro</span>
                <div className="relative">
                  <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                  <input
                    type="text"
                    value={crefCity}
                    onChange={(e) => setCrefCity(e.target.value)}
                    placeholder="Ex: São Paulo"
                    required
                    className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Anos de experiência</span>
                <div className="relative">
                  <Briefcase size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    placeholder="Ex: 5"
                    className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-number text-sm outline-none focus:border-accent transition"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Especialidades</span>
                <div className="relative">
                  <Award size={16} className="absolute left-3 top-3 text-accent" />
                  <textarea
                    value={specialties}
                    onChange={(e) => setSpecialties(e.target.value)}
                    placeholder="Ex: Hipertrofia, Emagrecimento, Reabilitação"
                    rows={3}
                    className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-body text-sm outline-none focus:border-accent transition resize-none"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Website</span>
                <div className="relative">
                  <Globe size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="www.seusite.com"
                    className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                  />
                </div>
              </label>
            </div>
          )}

          {professionalSuccess && (
            <p role="status" className="mt-5 rounded-lg border border-green-500/30 bg-green-900/10 px-4 py-3 text-sm text-green-400">
              Informações profissionais atualizadas com sucesso.
            </p>
          )}

          {professionalError && (
            <p role="alert" className="mt-5 rounded-lg border border-border px-4 py-3 text-sm text-accent">
              {professionalError}
            </p>
          )}

          {!loadingProfessional && (
            <div className="mt-6 flex items-center gap-3">
              <button
                type="submit"
                disabled={savingProfessional}
                className="flex-1 rounded-lg bg-accent px-5 py-3 font-body text-xs font-bold uppercase text-black transition hover:opacity-90 active:scale-98 disabled:opacity-50 disabled:cursor-wait"
              >
                {savingProfessional ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          )}
        </form>
        </div>
      )}

      {activeTab === 'assinatura' && (
        <div className="max-w-3xl animate-fade-in space-y-6">
          {subscription && (
            <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-xl shadow-black/30">
              <p className="text-xs uppercase font-bold text-text-secondary tracking-wider mb-1">
                Plano atual
              </p>
              <h3 className="font-title text-2xl uppercase tracking-wide text-text-primary">
                {PLAN_DETAILS[subscription.plan].label}
              </h3>
              <p className="font-body text-sm text-text-secondary mt-1">
                {PLAN_DETAILS[subscription.plan].limitLabel}
                {subscription.status === 'PAST_DUE' && (
                  <span className="ml-2 text-red-400 font-bold">— Pagamento pendente</span>
                )}
              </p>
              {subscription.currentPeriodEnd && subscription.status === 'ACTIVE' && (
                <p className="font-body text-xs text-text-secondary mt-1">
                  Válido até {formatDateUTC(subscription.currentPeriodEnd)}
                </p>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            {(Object.keys(PLAN_DETAILS) as PlanTier[]).map((plan) => {
              const details = PLAN_DETAILS[plan];
              const isCurrent = subscription?.plan === plan && subscription.status === 'ACTIVE';
              return (
                <div
                  key={plan}
                  className={`rounded-2xl border p-5 flex flex-col shadow-xl shadow-black/30 transition-all ${
                    isCurrent ? 'border-accent bg-accent/5' : 'border-border/60 bg-card'
                  }`}
                >
                  <h4 className="font-title text-lg uppercase tracking-wide text-text-primary">
                    {details.label}
                  </h4>
                  <p className="font-number text-xl font-bold text-accent mt-1">{details.price}</p>
                  <p className="font-body text-xs text-text-secondary mt-1">{details.limitLabel}</p>
                  <ul className="mt-4 space-y-1.5 flex-1">
                    {details.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 font-body text-xs text-text-secondary">
                        <Check size={12} className="text-accent shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  {plan === 'FREE' ? (
                    <div className="mt-4 text-center font-body text-xs uppercase font-bold text-text-secondary">
                      {isCurrent ? 'Plano atual' : '—'}
                    </div>
                  ) : isCurrent ? (
                    <button
                      type="button"
                      disabled
                      className="mt-4 w-full rounded-lg border border-accent/40 bg-accent/10 px-4 py-2.5 text-center font-body text-xs font-bold uppercase text-accent cursor-default"
                    >
                      Assinado
                    </button>
                  ) : checkoutPlan === plan ? (
                    <div className="mt-4 space-y-2">
                      <input
                        type="text"
                        value={cpfCnpj}
                        onChange={(e) => setCpfCnpj(e.target.value)}
                        placeholder="CPF (só números)"
                        className="w-full rounded-lg border border-border bg-base p-2.5 text-text-primary font-body text-xs outline-none focus:border-accent transition"
                      />
                      <button
                        type="button"
                        disabled={checkoutLoading}
                        onClick={() => handleCheckout(plan)}
                        className="w-full rounded-lg bg-accent px-4 py-2.5 font-body text-xs font-bold uppercase text-black transition hover:opacity-90 active:scale-98 disabled:opacity-50 disabled:cursor-wait"
                      >
                        {checkoutLoading ? 'Gerando link...' : 'Confirmar'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCheckout(plan)}
                      className="mt-4 w-full rounded-lg border border-accent/50 bg-transparent px-4 py-2.5 font-body text-xs font-bold uppercase text-accent transition hover:bg-accent/10 active:scale-98"
                    >
                      Assinar
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {checkoutError && (
            <p role="alert" className="rounded-lg border border-border px-4 py-3 text-sm text-accent">
              {checkoutError}
            </p>
          )}

          <p className="font-body text-xs text-text-secondary">
            O pagamento é processado pela Asaas via Pix ou cartão de crédito. Você será redirecionado para
            concluir o pagamento com segurança.
          </p>
        </div>
      )}

      {activeTab === 'conta' && (
        <>
        <form
          onSubmit={handleAccountSubmit}
          className="rounded-2xl border border-border/60 bg-card p-6 md:p-8 max-w-2xl animate-fade-in shadow-xl shadow-black/30 hover:shadow-[0_0_25px_rgba(175,145,80,0.3)] transition-all duration-300"
        >
          <h3 className="font-title text-lg uppercase tracking-wide text-text-primary mb-1">
            SEGURANÇA DA CONTA
          </h3>
          <p className="text-xs text-text-secondary mb-6">
            Altere sua senha de acesso. Seu email não pode ser alterado.
          </p>

          <div className="space-y-5">
            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Email</span>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type="email"
                  value={profile.email}
                  disabled
                  readOnly
                  className="w-full rounded-lg border border-border bg-base p-3 pl-10 text-text-secondary font-body text-sm outline-none cursor-not-allowed opacity-60"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Senha Atual</span>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full rounded-lg border border-border bg-base p-3 pl-10 pr-12 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition"
                >
                  {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Nova Senha</span>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres, com letra e número"
                  required
                  minLength={8}
                  className="w-full rounded-lg border border-border bg-base p-3 pl-10 pr-12 text-text-primary font-body text-sm outline-none focus:border-accent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition"
                >
                  {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider">Repetir Nova Senha</span>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirme a nova senha"
                  required
                  minLength={8}
                  className={`w-full rounded-lg border bg-base p-3 pl-10 pr-12 text-text-primary font-body text-sm outline-none transition ${
                    passwordMismatch
                      ? 'border-red-500/60 focus:border-red-500'
                      : 'border-border focus:border-accent'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition"
                >
                  {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passwordMismatch && (
                <span className="text-[10px] text-red-400 font-bold">As senhas não coincidem.</span>
              )}
            </label>
          </div>

          {accountSuccess && (
            <p role="status" className="mt-5 rounded-lg border border-green-500/30 bg-green-900/10 px-4 py-3 text-sm text-green-400">
              Senha alterada com sucesso.
            </p>
          )}

          {accountError && (
            <p role="alert" className="mt-5 rounded-lg border border-border px-4 py-3 text-sm text-accent">
              {accountError}
            </p>
          )}

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={handleCancelAccount}
              className="flex-1 rounded-lg border border-border bg-base px-5 py-3 font-body text-xs font-bold uppercase text-text-secondary transition hover:text-text-primary hover:border-text-secondary active:scale-98"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingAccount || passwordMismatch}
              className="flex-1 rounded-lg bg-accent px-5 py-3 font-body text-xs font-bold uppercase text-black transition hover:opacity-90 active:scale-98 disabled:opacity-50 disabled:cursor-wait"
            >
              {savingAccount ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>

        <div className="mt-6 rounded-2xl border border-border/60 bg-card p-6 md:p-8 max-w-2xl animate-fade-in shadow-xl shadow-black/30">
          <h3 className="font-title text-lg uppercase tracking-wide text-text-primary mb-1 flex items-center gap-2">
            <ShieldCheck size={18} />
            VERIFICAÇÃO EM DUAS ETAPAS
          </h3>
          <p className="text-xs text-text-secondary mb-4">
            Adicione uma camada extra de segurança exigindo um código do seu app autenticador a cada login.
          </p>
          <Link
            to="/configurar-2fa"
            className="inline-block rounded-lg bg-accent px-5 py-3 font-body text-xs font-bold uppercase text-black transition hover:opacity-90 active:scale-98"
          >
            Configurar 2FA
          </Link>
        </div>
        </>
      )}
    </section>
  );
}
