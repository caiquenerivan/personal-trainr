import { api } from './client';

// Espelha os tipos de packages/shared/src/types/feedback.ts (usados pelo app).
export type FeedbackSubject = 'EXERCISE' | 'SUGGESTION' | 'BUG' | 'OTHER';
export type FeedbackStatus = 'NEW' | 'READ' | 'DONE';

export const FEEDBACK_MESSAGE_MAX = 2000;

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

export type FeedbackExercise = {
  id: string;
  name: string;
  muscle: string | null;
  gifUrl: string | null;
  trainerId: string | null;
};

export type AdminFeedback = {
  id: string;
  userId: string;
  role: 'ADMIN' | 'TRAINER' | 'ALUNO';
  subject: FeedbackSubject;
  exerciseId: string | null;
  referenceUrl: string | null;
  message: string;
  status: FeedbackStatus;
  createdAt: string;
  user: { id: string; name: string; email: string };
  exercise: { id: string; name: string; gifUrl: string | null } | null;
};

export async function sendFeedback(payload: {
  subject: FeedbackSubject;
  message: string;
  exerciseId?: string | null;
  referenceUrl?: string | null;
}) {
  const response = await api.post('/api/feedback', payload);
  return response.data.feedback;
}

export async function listFeedbackExercises() {
  const response = await api.get<{ exercises: FeedbackExercise[] }>('/api/feedback/exercises');
  return response.data.exercises ?? [];
}

export async function listAdminFeedback(status?: FeedbackStatus) {
  const response = await api.get<{ feedbacks: AdminFeedback[]; counts: Record<FeedbackStatus, number> }>(
    '/api/admin/feedback',
    { params: status ? { status } : undefined },
  );
  return response.data;
}

export async function updateFeedbackStatus(id: string, status: FeedbackStatus) {
  const response = await api.patch<{ feedback: AdminFeedback }>(`/api/admin/feedback/${id}`, { status });
  return response.data.feedback;
}
