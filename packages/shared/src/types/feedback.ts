import type { Role } from './auth';
import type { CatalogExercise } from './trainer';

export type FeedbackSubject = 'EXERCISE' | 'SUGGESTION' | 'BUG' | 'OTHER';
export type FeedbackStatus = 'NEW' | 'READ' | 'DONE';

export const FEEDBACK_MESSAGE_MAX = 2000;

// Mesma ordem e textos no site e no app.
export const FEEDBACK_SUBJECT_LABELS: Record<FeedbackSubject, string> = {
  EXERCISE: 'Correção de animação/exercício',
  SUGGESTION: 'Sugestão',
  BUG: 'Problema no app',
  OTHER: 'Outro',
};

export const FEEDBACK_SUBJECTS = Object.keys(FEEDBACK_SUBJECT_LABELS) as FeedbackSubject[];

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  NEW: 'Novo',
  READ: 'Lido',
  DONE: 'Resolvido',
};

export type CreateFeedbackPayload = {
  subject: FeedbackSubject;
  message: string;
  exerciseId?: string | null;
  // link de vídeo mostrando a execução certa (só na correção de exercício)
  referenceUrl?: string | null;
};

export type Feedback = {
  id: string;
  userId: string;
  role: Role;
  subject: FeedbackSubject;
  exerciseId: string | null;
  referenceUrl: string | null;
  message: string;
  status: FeedbackStatus;
  createdAt: string;
};

export type AdminFeedback = Feedback & {
  user: { id: string; name: string; email: string };
  exercise: { id: string; name: string; gifUrl: string | null } | null;
};

export type FeedbackExercise = Pick<CatalogExercise, 'id' | 'name' | 'muscle' | 'gifUrl' | 'trainerId'>;
