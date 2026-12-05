-- Verificação do CREF: status analisado pelo admin e foto da carteira (privada).
DO $$ BEGIN
  CREATE TYPE "CrefStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "TrainerProfile" ADD COLUMN IF NOT EXISTS "crefStatus" "CrefStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "TrainerProfile" ADD COLUMN IF NOT EXISTS "crefCardPublicId" TEXT;
ALTER TABLE "TrainerProfile" ADD COLUMN IF NOT EXISTS "crefSubmittedAt" TIMESTAMP(3);
ALTER TABLE "TrainerProfile" ADD COLUMN IF NOT EXISTS "crefReviewedAt" TIMESTAMP(3);
ALTER TABLE "TrainerProfile" ADD COLUMN IF NOT EXISTS "crefRejectionReason" TEXT;
