import type { FeedbackStatus, FeedbackSubject, Role } from "../generated/prisma";
import { feedbackRepository } from "../repositories/feedback.repository";

export type CreateFeedbackInput = {
  subject: FeedbackSubject;
  message: string;
  exerciseId?: string | null;
  referenceUrl?: string | null;
};

export const feedbackService = {
  async create(userId: string, role: Role, input: CreateFeedbackInput) {
    let exerciseId: string | null = null;
    let referenceUrl: string | null = null;
    // Só faz sentido citar um exercício quando o assunto é correção de exercício/animação.
    if (input.subject === "EXERCISE" && input.exerciseId) {
      const exercise = await feedbackRepository.findExerciseById(input.exerciseId);
      if (!exercise || (exercise.trainerId !== null && exercise.trainerId !== userId)) {
        throw { status: 404, message: "Exercício não encontrado" };
      }
      exerciseId = exercise.id;
    }
    if (input.subject === "EXERCISE" && input.referenceUrl?.trim()) {
      referenceUrl = input.referenceUrl.trim();
    }

    return feedbackRepository.create({
      userId,
      role,
      subject: input.subject,
      exerciseId,
      referenceUrl,
      message: input.message.trim(),
    });
  },

  async listForAdmin(status?: FeedbackStatus) {
    const [feedbacks, counts] = await Promise.all([
      feedbackRepository.list(status),
      feedbackRepository.countByStatus(),
    ]);
    return { feedbacks, counts };
  },

  async updateStatus(id: string, status: FeedbackStatus) {
    const existing = await feedbackRepository.findById(id);
    if (!existing) {
      throw { status: 404, message: "Feedback não encontrado" };
    }
    return feedbackRepository.updateStatus(id, status);
  },

  async listSelectableExercises(userId: string, role: Role) {
    return feedbackRepository.listSelectableExercises(userId, role);
  },
};
