import { prisma } from "../lib/prisma";
import type { FeedbackStatus, FeedbackSubject, Role } from "../generated/prisma";

export type CreateFeedbackData = {
  userId: string;
  role: Role;
  subject: FeedbackSubject;
  exerciseId: string | null;
  referenceUrl: string | null;
  message: string;
};

const listInclude = {
  user: { select: { id: true, name: true, email: true } },
  exercise: { select: { id: true, name: true, gifUrl: true } },
} as const;

export const feedbackRepository = {
  async create(data: CreateFeedbackData) {
    return prisma.feedback.create({ data });
  },

  async list(status?: FeedbackStatus) {
    return prisma.feedback.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      include: listInclude,
      take: 500,
    });
  },

  async countByStatus() {
    const rows = await prisma.feedback.groupBy({ by: ["status"], _count: { _all: true } });
    const counts: Record<FeedbackStatus, number> = { NEW: 0, READ: 0, DONE: 0 };
    for (const row of rows) counts[row.status] = row._count._all;
    return counts;
  },

  async findById(id: string) {
    return prisma.feedback.findUnique({ where: { id } });
  },

  async updateStatus(id: string, status: FeedbackStatus) {
    return prisma.feedback.update({ where: { id }, data: { status }, include: listInclude });
  },

  // Exercícios que o usuário enxerga: os globais e, para o personal, os dele.
  async listSelectableExercises(userId: string, role: Role) {
    return prisma.exercise.findMany({
      where: role === "TRAINER" ? { OR: [{ trainerId: null }, { trainerId: userId }] } : { trainerId: null },
      select: { id: true, name: true, muscle: true, gifUrl: true, trainerId: true },
      orderBy: { name: "asc" },
    });
  },

  async findExerciseById(id: string) {
    return prisma.exercise.findUnique({ where: { id }, select: { id: true, trainerId: true } });
  },
};
