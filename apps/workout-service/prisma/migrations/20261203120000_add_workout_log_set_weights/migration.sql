-- carga de cada série do exercício concluído
ALTER TABLE "WorkoutLog" ADD COLUMN IF NOT EXISTS "setWeights" DOUBLE PRECISION[] NOT NULL DEFAULT ARRAY[]::DOUBLE PRECISION[];
