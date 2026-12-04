-- link de vídeo de referência na correção de animação/exercício
ALTER TABLE "Feedback" ADD COLUMN IF NOT EXISTS "referenceUrl" TEXT;
