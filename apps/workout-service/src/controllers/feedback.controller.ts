import { Request, Response } from "express";
import { z } from "zod";
import { logger } from "../lib/logger";
import { feedbackService } from "../services/feedback.service";

export const FEEDBACK_MESSAGE_MAX = 2000;

const createSchema = z.object({
  subject: z.enum(["EXERCISE", "SUGGESTION", "BUG", "OTHER"], { message: "Assunto inválido" }),
  message: z
    .string({ message: "Escreva sua mensagem" })
    .trim()
    .min(5, "A mensagem deve ter ao menos 5 caracteres")
    .max(FEEDBACK_MESSAGE_MAX, `A mensagem pode ter no máximo ${FEEDBACK_MESSAGE_MAX} caracteres`),
  exerciseId: z.string().uuid("Exercício inválido").optional().nullable(),
  // vídeo de referência da execução certa; só links http(s)
  referenceUrl: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .max(500, "Link do vídeo muito longo")
        .url("Link do vídeo inválido")
        .refine((url) => /^https?:\/\//i.test(url), "Link do vídeo inválido"),
    ])
    .optional()
    .nullable(),
});

const statusSchema = z.enum(["NEW", "READ", "DONE"], { message: "Status inválido" });

function handleError(res: Response, error: any, label: string) {
  if (error.status) {
    return res.status(error.status).json({ message: error.message });
  }
  logger.error({ err: error }, label);
  return res.status(500).json({ message: "Internal server error" });
}

export async function create(req: Request, res: Response): Promise<any> {
  try {
    const validation = createSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        message: validation.error.issues[0]?.message ?? "Validation error",
        errors: validation.error.format(),
      });
    }
    const feedback = await feedbackService.create(req.user!.id, req.user!.role, validation.data);
    return res.status(201).json({ feedback });
  } catch (error: any) {
    return handleError(res, error, "Create feedback error");
  }
}

export async function listExercises(req: Request, res: Response): Promise<any> {
  try {
    const exercises = await feedbackService.listSelectableExercises(req.user!.id, req.user!.role);
    return res.status(200).json({ exercises });
  } catch (error: any) {
    return handleError(res, error, "List feedback exercises error");
  }
}

export async function adminList(req: Request, res: Response): Promise<any> {
  try {
    let status: z.infer<typeof statusSchema> | undefined;
    if (req.query.status !== undefined && req.query.status !== "") {
      const parsed = statusSchema.safeParse(req.query.status);
      if (!parsed.success) {
        return res.status(400).json({ message: "Status inválido" });
      }
      status = parsed.data;
    }
    const result = await feedbackService.listForAdmin(status);
    return res.status(200).json(result);
  } catch (error: any) {
    return handleError(res, error, "Admin list feedback error");
  }
}

export async function adminUpdateStatus(req: Request, res: Response): Promise<any> {
  try {
    const parsed = z.object({ status: statusSchema }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Status inválido" });
    }
    const feedback = await feedbackService.updateStatus(req.params.id as string, parsed.data.status);
    return res.status(200).json({ feedback });
  } catch (error: any) {
    return handleError(res, error, "Admin update feedback status error");
  }
}
