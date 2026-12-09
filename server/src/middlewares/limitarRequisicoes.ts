import { rateLimit } from "express-rate-limit";

// =====================================================
// LIMITAR TENTATIVAS DE LOGIN
// =====================================================

export const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  skipSuccessfulRequests: true,

  message: {
    mensagem: "Muitas tentativas de login. Tente novamente em alguns minutos.",
  },
});

// =====================================================
// LIMITAR CADASTROS
// =====================================================

export const limitarCadastro = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    mensagem: "Muitas solicitações de cadastro. Tente novamente mais tarde.",
  },
});

// =====================================================
// LIMITAR ENVIO DE CONTEÚDO
// =====================================================

export const limitarEnvios = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 20,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    mensagem: "Limite de envios atingido. Tente novamente mais tarde.",
  },
});
