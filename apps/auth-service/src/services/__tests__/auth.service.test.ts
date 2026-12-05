import { describe, it, expect, vi, beforeEach } from "vitest";
import bcrypt from "bcrypt";
import { authenticator } from "otplib";
import { encryptSecret } from "../../lib/totpCrypto";

vi.mock("../../repositories/user.repository", () => ({
  userRepository: {
    findByEmail: vi.fn(),
    findByUsername: vi.fn(),
    findById: vi.fn(),
    findByIdWithHash: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updatePasswordHash: vi.fn(),
    updateEmailVerified: vi.fn(),
    setTwoFactorSecret: vi.fn(),
    enableTwoFactor: vi.fn(),
    disableTwoFactor: vi.fn(),
    updateTwoFactorBackupCodes: vi.fn(),
  },
}));
vi.mock("../../repositories/passwordResetToken.repository", () => ({
  passwordResetTokenRepository: {
    create: vi.fn(),
    findValidByHash: vi.fn(),
    markUsed: vi.fn(),
  },
}));
vi.mock("../../repositories/emailVerificationToken.repository", () => ({
  emailVerificationTokenRepository: {
    create: vi.fn(),
    findValidByHash: vi.fn(),
    markUsed: vi.fn(),
    deleteAllForUser: vi.fn(),
  },
}));
vi.mock("../../repositories/trainerProfile.repository", () => ({
  trainerProfileRepository: {
    findByUserId: vi.fn(),
    findByCref: vi.fn(),
    upsert: vi.fn(),
    setCrefCard: vi.fn(),
  },
}));
vi.mock("../upload.service", () => ({
  uploadCrefCard: vi.fn().mockResolvedValue("cref-cards/nova"),
  deleteCrefCard: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../../repositories/subscription.repository", () => ({
  subscriptionRepository: {
    findByUserId: vi.fn(),
    createDefault: vi.fn(),
    updateByUserId: vi.fn(),
  },
}));
vi.mock("../../repositories/refreshToken.repository", () => ({
  refreshTokenRepository: {
    create: vi.fn(),
    findByHash: vi.fn(),
    revoke: vi.fn(),
    revokeAllForUser: vi.fn(),
  },
}));
vi.mock("../../providers/EmailProvider", () => ({
  sendPasswordResetEmail: vi.fn(),
  sendVerificationEmail: vi.fn(),
}));

import { authService } from "../auth.service";
import { userRepository } from "../../repositories/user.repository";
import { passwordResetTokenRepository } from "../../repositories/passwordResetToken.repository";
import { emailVerificationTokenRepository } from "../../repositories/emailVerificationToken.repository";
import { trainerProfileRepository } from "../../repositories/trainerProfile.repository";
import { subscriptionRepository } from "../../repositories/subscription.repository";
import { refreshTokenRepository } from "../../repositories/refreshToken.repository";
import { sendPasswordResetEmail, sendVerificationEmail } from "../../providers/EmailProvider";

const baseUser = {
  id: "user-1",
  name: "Aluno Teste",
  email: "aluno@example.com",
  username: "alunoteste",
  passwordHash: "hashed",
  role: "ALUNO" as const,
  isActive: true,
  emailVerified: true,
  avatarUrl: null,
  phone: null,
  instagram: null,
  bio: null,
  weight: null,
  height: null,
  birthDate: null,
  createdAt: new Date(),
  twoFactorSecret: null,
  twoFactorEnabled: false,
  twoFactorBackupCodes: [] as string[],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("authService.register", () => {
  it("rejeita email já em uso", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(baseUser);

    await expect(
      authService.register({
        name: "X",
        email: "aluno@example.com",
        password: "senha123",
        role: "ALUNO",
        username: "x",
      }),
    ).rejects.toMatchObject({ status: 400, message: "Email already in use" });
  });

  it("rejeita username já em uso", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepository.findByUsername).mockResolvedValue(baseUser);

    await expect(
      authService.register({
        name: "X",
        email: "novo@example.com",
        password: "senha123",
        role: "ALUNO",
        username: "alunoteste",
      }),
    ).rejects.toMatchObject({ status: 400, message: "Nome de usuário já existe" });
  });

  it("rejeita cadastro de TRAINER sem CREF/UF/cidade", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepository.findByUsername).mockResolvedValue(null);

    await expect(
      authService.register({
        name: "Personal",
        email: "personal@example.com",
        password: "senha123",
        role: "TRAINER",
        username: "personal",
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: "Registro CREF, UF e cidade são obrigatórios para personal trainers",
    });
  });

  it("rejeita CREF já cadastrado por outro trainer", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepository.findByUsername).mockResolvedValue(null);
    vi.mocked(trainerProfileRepository.findByCref).mockResolvedValue({
      id: "tp-1",
      userId: "other-user",
      cref: "123456-G",
      crefState: "SP" as any,
      crefCity: "São Paulo",
      experienceYears: null,
      specialties: null,
      website: null,
    });

    await expect(
      authService.register({
        name: "Personal",
        email: "personal@example.com",
        password: "senha123",
        role: "TRAINER",
        username: "personal",
        cref: "123456-G",
        crefState: "SP",
        crefCity: "São Paulo",
      }),
    ).rejects.toMatchObject({ status: 400, message: "Este registro CREF já está cadastrado" });
  });

  it("cadastra ALUNO com sucesso sem criar TrainerProfile/Subscription", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepository.findByUsername).mockResolvedValue(null);
    vi.mocked(userRepository.create).mockResolvedValue({ ...baseUser } as any);

    const result = await authService.register({
      name: "Aluno Teste",
      email: "aluno@example.com",
      password: "senha123",
      role: "ALUNO",
      username: "alunoteste",
    });

    expect(result.user.id).toBe("user-1");
    expect(trainerProfileRepository.upsert).not.toHaveBeenCalled();
    expect(subscriptionRepository.createDefault).not.toHaveBeenCalled();
    expect(emailVerificationTokenRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1" }),
    );
    expect(sendVerificationEmail).toHaveBeenCalled();
  });

  it("cadastra TRAINER com sucesso criando TrainerProfile e Subscription (plano Grátis)", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepository.findByUsername).mockResolvedValue(null);
    vi.mocked(trainerProfileRepository.findByCref).mockResolvedValue(null);
    vi.mocked(userRepository.create).mockResolvedValue({
      ...baseUser,
      id: "trainer-1",
      role: "TRAINER",
    } as any);

    await authService.register({
      name: "Personal",
      email: "personal@example.com",
      password: "senha123",
      role: "TRAINER",
      username: "personal",
      cref: "123456-G",
      crefState: "SP",
      crefCity: "São Paulo",
    });

    expect(trainerProfileRepository.upsert).toHaveBeenCalledWith(
      "trainer-1",
      expect.objectContaining({ cref: "123456-G/SP", crefState: "SP", crefCity: "São Paulo" }),
    );
    expect(subscriptionRepository.createDefault).toHaveBeenCalledWith("trainer-1");
  });
});

describe("authService.login", () => {
  it("rejeita email inexistente", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);

    await expect(authService.login("nope@example.com", "senha123")).rejects.toMatchObject({
      status: 401,
      message: "Invalid email or password",
    });
  });

  it("rejeita senha incorreta", async () => {
    const hash = await bcrypt.hash("senhacerta", 10);
    vi.mocked(userRepository.findByEmail).mockResolvedValue({ ...baseUser, passwordHash: hash });

    await expect(authService.login(baseUser.email, "senhaerrada")).rejects.toMatchObject({
      status: 401,
      message: "Invalid email or password",
    });
  });

  it("retorna token e dados do usuário com senha correta", async () => {
    const hash = await bcrypt.hash("senhacerta", 10);
    vi.mocked(userRepository.findByEmail).mockResolvedValue({ ...baseUser, passwordHash: hash });

    const result = await authService.login(baseUser.email, "senhacerta");

    expect(result.token).toBeTruthy();
    expect(result.user.email).toBe(baseUser.email);
    expect((result.user as any).passwordHash).toBeUndefined();
  });

  it("rejeita usuário desativado mesmo com senha correta", async () => {
    const hash = await bcrypt.hash("senhacerta", 10);
    vi.mocked(userRepository.findByEmail).mockResolvedValue({ ...baseUser, passwordHash: hash, isActive: false });

    await expect(authService.login(baseUser.email, "senhacerta")).rejects.toMatchObject({
      status: 403,
      message: "Conta desativada. Entre em contato com o suporte.",
    });
  });

  it("rejeita login com e-mail não confirmado mesmo com senha correta", async () => {
    const hash = await bcrypt.hash("senhacerta", 10);
    vi.mocked(userRepository.findByEmail).mockResolvedValue({ ...baseUser, passwordHash: hash, emailVerified: false });

    await expect(authService.login(baseUser.email, "senhacerta")).rejects.toMatchObject({
      status: 403,
      message: "Confirme seu e-mail antes de fazer login. Verifique sua caixa de entrada.",
    });
  });

  it("rejeita login de conta OAuth-only (sem senha definida)", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue({ ...baseUser, passwordHash: null });

    await expect(authService.login(baseUser.email, "qualquersenha")).rejects.toMatchObject({
      status: 401,
      message: "Invalid email or password",
    });
  });

  it("retorna tempToken em vez do JWT final quando 2FA está ativo", async () => {
    const hash = await bcrypt.hash("senhacerta", 10);
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      ...baseUser,
      passwordHash: hash,
      twoFactorEnabled: true,
      twoFactorSecret: encryptSecret(authenticator.generateSecret()),
    });

    const result = await authService.login(baseUser.email, "senhacerta");

    expect(result).toMatchObject({ requiresTwoFactor: true });
    expect((result as any).tempToken).toBeTruthy();
    expect((result as any).token).toBeUndefined();
  });

  it("sinaliza requiresTwoFactorSetup para ADMIN sem 2FA, mas ainda emite o token", async () => {
    const hash = await bcrypt.hash("senhacerta", 10);
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      ...baseUser,
      passwordHash: hash,
      role: "ADMIN" as any,
    });

    const result = await authService.login(baseUser.email, "senhacerta");

    expect((result as any).token).toBeTruthy();
    expect((result as any).user.requiresTwoFactorSetup).toBe(true);
  });
});

describe("authService.setupTwoFactor", () => {
  it("gera e cifra um novo secret, retornando QR code e secret em texto", async () => {
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({ ...baseUser });

    const result = await authService.setupTwoFactor(baseUser.id);

    expect(result.secret).toBeTruthy();
    expect(result.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(userRepository.setTwoFactorSecret).toHaveBeenCalledWith(baseUser.id, expect.any(String));
    // o secret salvo no banco deve estar cifrado, não em texto plano
    const savedSecret = vi.mocked(userRepository.setTwoFactorSecret).mock.calls[0][1];
    expect(savedSecret).not.toBe(result.secret);
  });
});

describe("authService.confirmTwoFactor", () => {
  it("rejeita código inválido", async () => {
    const secret = authenticator.generateSecret();
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({
      ...baseUser,
      twoFactorSecret: encryptSecret(secret),
    });

    await expect(authService.confirmTwoFactor(baseUser.id, "000000")).rejects.toMatchObject({
      status: 400,
      message: "Código inválido",
    });
    expect(userRepository.enableTwoFactor).not.toHaveBeenCalled();
  });

  it("habilita 2FA e retorna 8 backup codes com código válido", async () => {
    const secret = authenticator.generateSecret();
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({
      ...baseUser,
      twoFactorSecret: encryptSecret(secret),
    });

    const code = authenticator.generate(secret);
    const result = await authService.confirmTwoFactor(baseUser.id, code);

    expect(result.backupCodes).toHaveLength(8);
    expect(userRepository.enableTwoFactor).toHaveBeenCalledWith(
      baseUser.id,
      expect.arrayContaining([expect.any(String)]),
    );
  });
});

describe("authService.disableTwoFactor", () => {
  it("bloqueia ADMIN de desabilitar 2FA", async () => {
    await expect(authService.disableTwoFactor(baseUser.id, "ADMIN", "123456")).rejects.toMatchObject({
      status: 400,
      message: "Administradores não podem desabilitar a verificação em duas etapas",
    });
    expect(userRepository.disableTwoFactor).not.toHaveBeenCalled();
  });

  it("desabilita 2FA para TRAINER/ALUNO com código válido", async () => {
    const secret = authenticator.generateSecret();
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({
      ...baseUser,
      twoFactorEnabled: true,
      twoFactorSecret: encryptSecret(secret),
    });

    const code = authenticator.generate(secret);
    const result = await authService.disableTwoFactor(baseUser.id, "ALUNO", code);

    expect(userRepository.disableTwoFactor).toHaveBeenCalledWith(baseUser.id);
    expect(result.message).toBe("2FA desativado com sucesso");
  });
});

describe("authService.verifyTwoFactor", () => {
  async function issueTempToken(secret: string) {
    const hash = await bcrypt.hash("senhacerta", 10);
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      ...baseUser,
      passwordHash: hash,
      twoFactorEnabled: true,
      twoFactorSecret: encryptSecret(secret),
    });
    const loginResult = await authService.login(baseUser.email, "senhacerta");
    return (loginResult as any).tempToken as string;
  }

  it("rejeita tempToken inválido/malformado", async () => {
    await expect(authService.verifyTwoFactor("token-invalido", "123456")).rejects.toMatchObject({
      status: 401,
    });
  });

  it("rejeita um JWT de sessão normal (sem scope 2fa-pending) usado como tempToken", async () => {
    const jwt = await import("jsonwebtoken");
    const normalToken = jwt.default.sign({ userId: baseUser.id, role: "ALUNO" }, "test-jwt-secret", { expiresIn: "1d" });

    await expect(authService.verifyTwoFactor(normalToken, "123456")).rejects.toMatchObject({
      status: 401,
      message: "Token inválido",
    });
  });

  it("emite o JWT final com código TOTP válido", async () => {
    const secret = authenticator.generateSecret();
    const tempToken = await issueTempToken(secret);
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({
      ...baseUser,
      twoFactorEnabled: true,
      twoFactorSecret: encryptSecret(secret),
    });

    const code = authenticator.generate(secret);
    const result = await authService.verifyTwoFactor(tempToken, code);

    expect(result.token).toBeTruthy();
    expect(result.user.id).toBe(baseUser.id);
  });

  it("aceita um backup code válido e o consome (uso único)", async () => {
    const secret = authenticator.generateSecret();
    const tempToken = await issueTempToken(secret);
    const backupCode = "abc1234567";
    const backupHash = require("crypto").createHash("sha256").update(backupCode).digest("hex");
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({
      ...baseUser,
      twoFactorEnabled: true,
      twoFactorSecret: encryptSecret(secret),
      twoFactorBackupCodes: [backupHash],
    });

    const result = await authService.verifyTwoFactor(tempToken, backupCode);

    expect(result.token).toBeTruthy();
    expect(userRepository.updateTwoFactorBackupCodes).toHaveBeenCalledWith(baseUser.id, []);
  });

  it("rejeita código TOTP e backup code inválidos", async () => {
    const secret = authenticator.generateSecret();
    const tempToken = await issueTempToken(secret);
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({
      ...baseUser,
      twoFactorEnabled: true,
      twoFactorSecret: encryptSecret(secret),
    });

    await expect(authService.verifyTwoFactor(tempToken, "000000")).rejects.toMatchObject({
      status: 401,
      message: "Código inválido",
    });
  });
});

describe("authService.verifyEmail", () => {
  it("rejeita token inválido ou expirado", async () => {
    vi.mocked(emailVerificationTokenRepository.findValidByHash).mockResolvedValue(null);

    await expect(authService.verifyEmail("token-invalido")).rejects.toMatchObject({
      status: 400,
      message: "Token inválido ou expirado",
    });
  });

  it("confirma o email e marca o token como usado", async () => {
    vi.mocked(emailVerificationTokenRepository.findValidByHash).mockResolvedValue({
      id: "verify-1",
      userId: baseUser.id,
      tokenHash: "hash",
      expiresAt: new Date(Date.now() + 10000),
      usedAt: null,
      createdAt: new Date(),
    });

    const result = await authService.verifyEmail("token-valido");

    expect(userRepository.updateEmailVerified).toHaveBeenCalledWith(baseUser.id, true);
    expect(emailVerificationTokenRepository.markUsed).toHaveBeenCalledWith("verify-1");
    expect(result.message).toBe("E-mail confirmado com sucesso");
  });
});

describe("authService.resendVerification", () => {
  it("responde mensagem genérica quando o usuário não existe (anti-enumeração)", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);

    const result = await authService.resendVerification("naoexiste@example.com");

    expect(emailVerificationTokenRepository.deleteAllForUser).not.toHaveBeenCalled();
    expect(result.message).toContain("Se o email existir em nossa base");
  });

  it("responde a mesma mensagem genérica quando o usuário já confirmou o email (não reenvia)", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue({ ...baseUser, emailVerified: true });

    const result = await authService.resendVerification(baseUser.email);

    expect(emailVerificationTokenRepository.deleteAllForUser).not.toHaveBeenCalled();
    expect(result.message).toContain("Se o email existir em nossa base");
  });

  it("invalida tokens antigos e envia um novo quando o usuário existe e não confirmou", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue({ ...baseUser, emailVerified: false });

    const result = await authService.resendVerification(baseUser.email);

    expect(emailVerificationTokenRepository.deleteAllForUser).toHaveBeenCalledWith(baseUser.id);
    expect(emailVerificationTokenRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: baseUser.id }),
    );
    expect(sendVerificationEmail).toHaveBeenCalled();
    expect(result.message).toContain("Se o email existir em nossa base");
  });
});

describe("authService.requestPasswordReset", () => {
  it("não vaza se o email existe: sempre retorna a mesma mensagem genérica", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);

    const result = await authService.requestPasswordReset("naoexiste@example.com");

    expect(result.message).toBe("Se o email existir em nossa base, enviaremos um link de redefinição.");
    expect(passwordResetTokenRepository.create).not.toHaveBeenCalled();
  });

  it("cria token e envia email quando o usuário existe", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(baseUser);

    const result = await authService.requestPasswordReset(baseUser.email);

    expect(passwordResetTokenRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: baseUser.id }),
    );
    expect(sendPasswordResetEmail).toHaveBeenCalled();
    expect(result.message).toBe("Se o email existir em nossa base, enviaremos um link de redefinição.");
  });

  it("retorna sucesso mesmo se o envio de email falhar (não derruba a request)", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(baseUser);
    vi.mocked(sendPasswordResetEmail).mockRejectedValue(new Error("SMTP down"));

    const result = await authService.requestPasswordReset(baseUser.email);

    expect(result.message).toBe("Se o email existir em nossa base, enviaremos um link de redefinição.");
  });
});

describe("authService.resetPassword", () => {
  it("rejeita token inválido ou expirado", async () => {
    vi.mocked(passwordResetTokenRepository.findValidByHash).mockResolvedValue(null);

    await expect(authService.resetPassword("token-invalido", "novaSenha123")).rejects.toMatchObject({
      status: 400,
      message: "Token inválido ou expirado",
    });
  });

  it("redefine a senha e marca o token como usado", async () => {
    vi.mocked(passwordResetTokenRepository.findValidByHash).mockResolvedValue({
      id: "reset-1",
      userId: baseUser.id,
      tokenHash: "hash",
      expiresAt: new Date(Date.now() + 10000),
      usedAt: null,
      createdAt: new Date(),
    });

    const result = await authService.resetPassword("token-valido", "novaSenha123");

    expect(userRepository.updatePasswordHash).toHaveBeenCalledWith(baseUser.id, expect.any(String));
    expect(passwordResetTokenRepository.markUsed).toHaveBeenCalledWith("reset-1");
    expect(result.message).toBe("Senha redefinida com sucesso");
  });
});

describe("authService.getSubscription", () => {
  it("rejeita usuário que não é TRAINER", async () => {
    await expect(authService.getSubscription("user-1", "ALUNO")).rejects.toMatchObject({
      status: 403,
      message: "Apenas treinadores possuem assinatura",
    });
  });

  it("cria assinatura padrão (Grátis) se o trainer ainda não tem uma", async () => {
    vi.mocked(subscriptionRepository.findByUserId).mockResolvedValue(null);
    vi.mocked(subscriptionRepository.createDefault).mockResolvedValue({
      id: "sub-1",
      userId: "trainer-1",
      plan: "FREE",
      status: "ACTIVE",
      asaasCustomerId: null,
      asaasSubscriptionId: null,
      currentPeriodEnd: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await authService.getSubscription("trainer-1", "TRAINER");

    expect(result.subscription.plan).toBe("FREE");
    expect(result.subscription.studentLimit).toBe(3);
  });

  it("retorna studentLimit null para plano Ilimitado", async () => {
    vi.mocked(subscriptionRepository.findByUserId).mockResolvedValue({
      id: "sub-1",
      userId: "trainer-1",
      plan: "UNLIMITED",
      status: "ACTIVE",
      asaasCustomerId: "cus_1",
      asaasSubscriptionId: "sub_1",
      currentPeriodEnd: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await authService.getSubscription("trainer-1", "TRAINER");

    expect(result.subscription.studentLimit).toBeNull();
  });
});

describe("authService.updateTrainerProfile", () => {
  it("rejeita usuário que não é TRAINER", async () => {
    await expect(
      authService.updateTrainerProfile("user-1", "ALUNO", {
        cref: "1",
        crefState: "SP" as any,
        crefCity: "SP",
      }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("rejeita CREF já usado por outro trainer", async () => {
    vi.mocked(trainerProfileRepository.findByCref).mockResolvedValue({
      id: "tp-1",
      userId: "outro-trainer",
      cref: "123456-G",
      crefState: "SP" as any,
      crefCity: "São Paulo",
      experienceYears: null,
      specialties: null,
      website: null,
    });

    await expect(
      authService.updateTrainerProfile("trainer-1", "TRAINER", {
        cref: "123456-G",
        crefState: "SP" as any,
        crefCity: "São Paulo",
      }),
    ).rejects.toMatchObject({ status: 400, message: "Este registro CREF já está cadastrado" });
  });

  it("permite manter o próprio CREF ao atualizar outros campos", async () => {
    vi.mocked(trainerProfileRepository.findByCref).mockResolvedValue({
      id: "tp-1",
      userId: "trainer-1",
      cref: "123456-G",
      crefState: "SP" as any,
      crefCity: "São Paulo",
      experienceYears: null,
      specialties: null,
      website: null,
    });
    vi.mocked(trainerProfileRepository.upsert).mockResolvedValue({
      id: "tp-1",
      userId: "trainer-1",
      cref: "123456-G",
      crefState: "SP" as any,
      crefCity: "São Paulo",
      experienceYears: 5,
      specialties: "Hipertrofia",
      website: null,
    });

    const result = await authService.updateTrainerProfile("trainer-1", "TRAINER", {
      cref: "123456-G",
      crefState: "SP" as any,
      crefCity: "São Paulo",
      experienceYears: 5,
      specialties: "Hipertrofia",
    });

    expect(result.trainerProfile.experienceYears).toBe(5);
  });
});

describe("verificação do CREF", () => {
  const profile = {
    id: "tp-1",
    userId: "trainer-1",
    cref: "123456-G/SP",
    crefState: "SP" as any,
    crefCity: "São Paulo",
    experienceYears: null,
    specialties: null,
    website: null,
    crefStatus: "VERIFIED" as any,
    crefCardPublicId: "cref-cards/antiga",
    crefSubmittedAt: null,
    crefReviewedAt: new Date(),
    crefRejectionReason: null,
  };

  it("recusa no cadastro um CREF fora do formato", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepository.findByUsername).mockResolvedValue(null);
    await expect(
      authService.register({
        name: "P",
        email: "p@example.com",
        password: "senha123",
        role: "TRAINER",
        username: "p",
        cref: "999",
        crefState: "SP",
        crefCity: "São Paulo",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("trocar o CREF volta a conta para pendente e apaga a carteira antiga", async () => {
    const { deleteCrefCard } = await import("../upload.service");
    vi.mocked(trainerProfileRepository.findByCref).mockResolvedValue(null);
    vi.mocked(trainerProfileRepository.findByUserId).mockResolvedValue(profile);
    vi.mocked(trainerProfileRepository.upsert).mockImplementation(async (_id, data) => ({ ...profile, ...data }) as any);

    const result = await authService.updateTrainerProfile("trainer-1", "TRAINER", {
      cref: "654321-G",
      crefState: "SP" as any,
      crefCity: "São Paulo",
    });

    expect(trainerProfileRepository.upsert).toHaveBeenCalledWith(
      "trainer-1",
      expect.objectContaining({ cref: "654321-G/SP", crefStatus: "PENDING", crefCardPublicId: null }),
    );
    expect(deleteCrefCard).toHaveBeenCalledWith("cref-cards/antiga");
    expect(result.trainerProfile).not.toHaveProperty("crefCardPublicId");
  });

  it("manter o mesmo CREF não mexe na verificação", async () => {
    vi.mocked(trainerProfileRepository.findByCref).mockResolvedValue(profile);
    vi.mocked(trainerProfileRepository.findByUserId).mockResolvedValue(profile);
    vi.mocked(trainerProfileRepository.upsert).mockImplementation(async (_id, data) => ({ ...profile, ...data }) as any);

    await authService.updateTrainerProfile("trainer-1", "TRAINER", {
      cref: "123456-g/sp",
      crefState: "SP" as any,
      crefCity: "Campinas",
    });

    expect(trainerProfileRepository.upsert).toHaveBeenCalledWith(
      "trainer-1",
      expect.not.objectContaining({ crefStatus: "PENDING" }),
    );
  });

  it("não aceita nova carteira de quem já está verificado", async () => {
    vi.mocked(trainerProfileRepository.findByUserId).mockResolvedValue(profile);
    await expect(authService.submitCrefCard("trainer-1", "TRAINER", Buffer.from("x"))).rejects.toMatchObject({ status: 400 });
  });
});

describe("authService sessão mobile (refresh token)", () => {
  const storedToken = {
    id: "rt-1",
    userId: "user-1",
    tokenHash: "hash",
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    createdAt: new Date(),
  };

  it("login web não emite refresh token", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      ...baseUser,
      passwordHash: await bcrypt.hash("senha123", 4),
    });

    const result = await authService.login("aluno@example.com", "senha123");

    expect(result).not.toHaveProperty("refreshToken");
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
  });

  it("login mobile emite refresh token e persiste só o hash", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue({
      ...baseUser,
      passwordHash: await bcrypt.hash("senha123", 4),
    });

    const result = (await authService.login("aluno@example.com", "senha123", "mobile")) as any;

    expect(result.refreshToken).toMatch(/^[0-9a-f]{64}$/);
    const saved = vi.mocked(refreshTokenRepository.create).mock.calls[0][0];
    expect(saved.userId).toBe("user-1");
    expect(saved.tokenHash).not.toBe(result.refreshToken);
  });

  it("refresh rotaciona: revoga o atual e emite um novo", async () => {
    vi.mocked(refreshTokenRepository.findByHash).mockResolvedValue(storedToken);
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue(baseUser);
    vi.mocked(refreshTokenRepository.revoke).mockResolvedValue(true);

    const result = await authService.refreshSession("raw-token");

    expect(refreshTokenRepository.revoke).toHaveBeenCalledWith("rt-1");
    expect(result.token).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(result.user.id).toBe("user-1");
  });

  it("refresh com token já revogado encerra todas as sessões do usuário", async () => {
    vi.mocked(refreshTokenRepository.findByHash).mockResolvedValue({
      ...storedToken,
      revokedAt: new Date(),
    });

    await expect(authService.refreshSession("raw-token")).rejects.toMatchObject({ status: 401 });
    expect(refreshTokenRepository.revokeAllForUser).toHaveBeenCalledWith("user-1");
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
  });

  it("refresh com token expirado é rejeitado", async () => {
    vi.mocked(refreshTokenRepository.findByHash).mockResolvedValue({
      ...storedToken,
      expiresAt: new Date(Date.now() - 1000),
    });

    await expect(authService.refreshSession("raw-token")).rejects.toMatchObject({ status: 401 });
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
  });

  it("refresh de usuário desativado é rejeitado", async () => {
    vi.mocked(refreshTokenRepository.findByHash).mockResolvedValue(storedToken);
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue({ ...baseUser, isActive: false });

    await expect(authService.refreshSession("raw-token")).rejects.toMatchObject({ status: 401 });
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
  });

  it("refresh perde a corrida quando outro uso já rotacionou o token", async () => {
    vi.mocked(refreshTokenRepository.findByHash).mockResolvedValue(storedToken);
    vi.mocked(userRepository.findByIdWithHash).mockResolvedValue(baseUser);
    vi.mocked(refreshTokenRepository.revoke).mockResolvedValue(false);

    await expect(authService.refreshSession("raw-token")).rejects.toMatchObject({ status: 401 });
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
  });

  it("redefinir senha encerra as sessões mobile", async () => {
    vi.mocked(passwordResetTokenRepository.findValidByHash).mockResolvedValue({
      id: "prt-1",
      userId: "user-1",
      tokenHash: "h",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      createdAt: new Date(),
    });

    await authService.resetPassword("token", "novaSenha123");

    expect(refreshTokenRepository.revokeAllForUser).toHaveBeenCalledWith("user-1");
  });
});
