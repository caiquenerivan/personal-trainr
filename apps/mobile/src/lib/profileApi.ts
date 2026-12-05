import type { TrainerProfile, UserData } from '@personaltrainr/shared';
import { api } from './api';
import type { PickedImage } from './pickImage';

// Rotas de perfil com envio de arquivo (FormData do React Native), fora do
// pacote compartilhado porque o FormData do web é outro.

export type ProfileFields = {
  name: string;
  username: string;
  phone: string;
  bio: string;
  instagram: string;
  weight: string;
  height: string;
  birthDate: string; // AAAA-MM-DD ou vazio
};

function appendImage(form: FormData, field: string, image: PickedImage) {
  // o FormData do React Native aceita { uri, name, type } como arquivo
  form.append(field, { uri: image.uri, name: image.name, type: image.type } as unknown as Blob);
}

// Mesmos campos do perfil do site; vazio apaga o valor no servidor.
export async function updateProfile(fields: ProfileFields, avatar: PickedImage | null) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  if (avatar) appendImage(form, 'avatar', avatar);
  const response = await api.put<{ user: UserData }>('/api/users/profile', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000,
  });
  return response.data.user;
}

export async function changePassword(currentPassword: string, newPassword: string) {
  await api.put('/api/users/change-password', { currentPassword, newPassword });
}

export type TrainerProfileFields = {
  cref: string;
  crefState: string;
  crefCity: string;
  experienceYears: number | null;
  specialties: string | null;
  website: string | null;
};

export async function updateTrainerProfile(fields: TrainerProfileFields) {
  const response = await api.put<{ trainerProfile: TrainerProfile }>('/api/users/trainer-profile', fields);
  return response.data.trainerProfile;
}

// Foto da carteira do CREF para o admin conferir.
export async function uploadCrefCard(image: PickedImage) {
  const form = new FormData();
  appendImage(form, 'card', image);
  const response = await api.put<{ trainerProfile: TrainerProfile }>('/api/users/trainer-profile/cref-card', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000,
  });
  return response.data.trainerProfile;
}
