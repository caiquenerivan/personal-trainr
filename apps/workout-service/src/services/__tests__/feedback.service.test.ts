import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../repositories/feedback.repository", () => ({
  feedbackRepository: {
    create: vi.fn(),
    list: vi.fn(),
    countByStatus: vi.fn(),
    findById: vi.fn(),
    updateStatus: vi.fn(),
    listSelectableExercises: vi.fn(),
    findExerciseById: vi.fn(),
  },
}));

import { feedbackService } from "../feedback.service";
import { feedbackRepository } from "../../repositories/feedback.repository";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(feedbackRepository.create).mockImplementation(async (data) => ({ id: "fb-1", ...data }) as any);
});

describe("feedbackService.create", () => {
  it("salva a sugestão com o papel do usuário e a mensagem sem espaços nas pontas", async () => {
    await feedbackService.create("aluno-1", "ALUNO", { subject: "SUGGESTION", message: "  Quero modo escuro  " });

    expect(feedbackRepository.create).toHaveBeenCalledWith({
      userId: "aluno-1",
      role: "ALUNO",
      subject: "SUGGESTION",
      exerciseId: null,
      referenceUrl: null,
      message: "Quero modo escuro",
    });
    expect(feedbackRepository.findExerciseById).not.toHaveBeenCalled();
  });

  it("guarda o exercício citado quando o assunto é correção de exercício", async () => {
    vi.mocked(feedbackRepository.findExerciseById).mockResolvedValue({ id: "ex-1", trainerId: null });

    await feedbackService.create("aluno-1", "ALUNO", {
      subject: "EXERCISE",
      message: "A animação está espelhada",
      exerciseId: "ex-1",
    });

    expect(feedbackRepository.create).toHaveBeenCalledWith(expect.objectContaining({ exerciseId: "ex-1" }));
  });

  it("ignora exercício e vídeo quando o assunto não é sobre exercício", async () => {
    await feedbackService.create("trainer-1", "TRAINER", {
      subject: "BUG",
      message: "O app fechou sozinho",
      exerciseId: "ex-1",
      referenceUrl: "https://youtu.be/abc",
    });

    expect(feedbackRepository.findExerciseById).not.toHaveBeenCalled();
    expect(feedbackRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ exerciseId: null, referenceUrl: null }),
    );
  });

  it("guarda o vídeo de referência na correção de exercício, mesmo sem exercício escolhido", async () => {
    await feedbackService.create("aluno-1", "ALUNO", {
      subject: "EXERCISE",
      message: "A pegada está errada",
      referenceUrl: "  https://youtu.be/abc  ",
    });

    expect(feedbackRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ exerciseId: null, referenceUrl: "https://youtu.be/abc" }),
    );
  });

  it("trata vídeo vazio como sem vídeo", async () => {
    await feedbackService.create("aluno-1", "ALUNO", { subject: "EXERCISE", message: "A pegada está errada", referenceUrl: "" });

    expect(feedbackRepository.create).toHaveBeenCalledWith(expect.objectContaining({ referenceUrl: null }));
  });

  it("rejeita exercício inexistente", async () => {
    vi.mocked(feedbackRepository.findExerciseById).mockResolvedValue(null);

    await expect(
      feedbackService.create("aluno-1", "ALUNO", { subject: "EXERCISE", message: "Animação errada", exerciseId: "x" }),
    ).rejects.toMatchObject({ status: 404 });
    expect(feedbackRepository.create).not.toHaveBeenCalled();
  });

  it("rejeita exercício particular de outro personal", async () => {
    vi.mocked(feedbackRepository.findExerciseById).mockResolvedValue({ id: "ex-2", trainerId: "trainer-2" });

    await expect(
      feedbackService.create("trainer-1", "TRAINER", { subject: "EXERCISE", message: "Animação errada", exerciseId: "ex-2" }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("aceita exercício particular do próprio personal", async () => {
    vi.mocked(feedbackRepository.findExerciseById).mockResolvedValue({ id: "ex-3", trainerId: "trainer-1" });

    await feedbackService.create("trainer-1", "TRAINER", { subject: "EXERCISE", message: "Animação errada", exerciseId: "ex-3" });

    expect(feedbackRepository.create).toHaveBeenCalledWith(expect.objectContaining({ exerciseId: "ex-3" }));
  });
});

describe("feedbackService.listForAdmin", () => {
  it("devolve a lista filtrada e a contagem por status", async () => {
    vi.mocked(feedbackRepository.list).mockResolvedValue([{ id: "fb-1" }] as any);
    vi.mocked(feedbackRepository.countByStatus).mockResolvedValue({ NEW: 1, READ: 2, DONE: 3 });

    const result = await feedbackService.listForAdmin("NEW");

    expect(feedbackRepository.list).toHaveBeenCalledWith("NEW");
    expect(result).toEqual({ feedbacks: [{ id: "fb-1" }], counts: { NEW: 1, READ: 2, DONE: 3 } });
  });
});

describe("feedbackService.updateStatus", () => {
  it("retorna 404 para feedback inexistente", async () => {
    vi.mocked(feedbackRepository.findById).mockResolvedValue(null);

    await expect(feedbackService.updateStatus("nope", "DONE")).rejects.toMatchObject({ status: 404 });
    expect(feedbackRepository.updateStatus).not.toHaveBeenCalled();
  });

  it("atualiza o status do feedback", async () => {
    vi.mocked(feedbackRepository.findById).mockResolvedValue({ id: "fb-1" } as any);
    vi.mocked(feedbackRepository.updateStatus).mockResolvedValue({ id: "fb-1", status: "READ" } as any);

    const result = await feedbackService.updateStatus("fb-1", "READ");

    expect(feedbackRepository.updateStatus).toHaveBeenCalledWith("fb-1", "READ");
    expect(result).toMatchObject({ status: "READ" });
  });
});
