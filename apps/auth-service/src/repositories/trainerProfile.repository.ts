import { prisma } from "../lib/prisma";
import type { CrefStatus, TrainerProfile, UF } from "../generated/prisma/client";

export interface TrainerProfileData {
  cref: string;
  crefState: UF;
  crefCity: string;
  experienceYears?: number | null;
  specialties?: string | null;
  website?: string | null;
  crefStatus?: CrefStatus;
  crefCardPublicId?: string | null;
  crefSubmittedAt?: Date | null;
  crefReviewedAt?: Date | null;
  crefRejectionReason?: string | null;
}

export const trainerProfileRepository = {
  async findByUserId(userId: string): Promise<TrainerProfile | null> {
    return prisma.trainerProfile.findUnique({ where: { userId } });
  },

  async findByCref(cref: string): Promise<TrainerProfile | null> {
    return prisma.trainerProfile.findUnique({ where: { cref } });
  },

  // Nova foto da carteira: volta para a fila do admin.
  async setCrefCard(userId: string, publicId: string): Promise<TrainerProfile> {
    return prisma.trainerProfile.update({
      where: { userId },
      data: { crefCardPublicId: publicId, crefSubmittedAt: new Date(), crefStatus: "PENDING", crefRejectionReason: null },
    });
  },

  // Fila de verificação do admin: os que enviaram a carteira primeiro.
  async findForReview(status: CrefStatus) {
    return prisma.trainerProfile.findMany({
      where: { crefStatus: status },
      orderBy: [{ crefSubmittedAt: { sort: "asc", nulls: "last" } }],
      take: 100,
      include: { user: { select: { id: true, name: true, email: true, username: true, avatarUrl: true, createdAt: true } } },
    });
  },

  async review(userId: string, data: { crefStatus: CrefStatus; crefRejectionReason: string | null }): Promise<TrainerProfile> {
    return prisma.trainerProfile.update({
      where: { userId },
      data: { ...data, crefReviewedAt: new Date(), crefCardPublicId: null },
    });
  },

  async countByStatus() {
    const rows = await prisma.trainerProfile.groupBy({ by: ["crefStatus"], _count: true });
    return Object.fromEntries(rows.map((r) => [r.crefStatus, r._count])) as Partial<Record<CrefStatus, number>>;
  },

  async upsert(userId: string, data: TrainerProfileData): Promise<TrainerProfile> {
    return prisma.trainerProfile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  },
};
