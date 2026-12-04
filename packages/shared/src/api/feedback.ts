import type { AxiosInstance } from 'axios';
import type {
  AdminFeedback,
  CreateFeedbackPayload,
  Feedback,
  FeedbackExercise,
  FeedbackStatus,
} from '../types/feedback';

// Aba "Sugestões / Feedback" (aluno e personal) e a lista do admin.
export function createFeedbackApi(api: AxiosInstance) {
  return {
    async send(payload: CreateFeedbackPayload) {
      const response = await api.post<{ feedback: Feedback }>('/api/feedback', payload);
      return response.data.feedback;
    },

    // Exercícios que podem ser citados (globais + os do próprio personal).
    async listExercises() {
      const response = await api.get<{ exercises: FeedbackExercise[] }>('/api/feedback/exercises');
      return response.data.exercises ?? [];
    },

    async adminList(status?: FeedbackStatus) {
      const response = await api.get<{ feedbacks: AdminFeedback[]; counts: Record<FeedbackStatus, number> }>(
        '/api/admin/feedback',
        { params: status ? { status } : undefined },
      );
      return response.data;
    },

    async adminUpdateStatus(id: string, status: FeedbackStatus) {
      const response = await api.patch<{ feedback: AdminFeedback }>(`/api/admin/feedback/${id}`, { status });
      return response.data.feedback;
    },
  };
}
