import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { limitFromEnv, rateLimit } from "../middlewares/rate-limit";
import { validate } from "../middlewares/validate";
import { loginSchema, registerSchema } from "../schemas/auth.schema";

export const authRoutes = Router();

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// Freia tentativa de senha em massa: 10 logins por IP a cada 15 minutos.
const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: limitFromEnv("RATE_LIMIT_LOGIN_MAX", 10),
  message: "Muitas tentativas de login. Tente de novo em alguns minutos.",
});

// Cadastro e refresh também são alvos de abuso, com limites mais folgados.
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: limitFromEnv("RATE_LIMIT_REGISTER_MAX", 5),
  message: "Muitos cadastros a partir deste endereço. Tente de novo mais tarde.",
});

// Cada demonstração grava uma conta inteira no banco, então também tem teto.
const demoLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: limitFromEnv("RATE_LIMIT_DEMO_MAX", 10),
  message: "Muitas demonstrações a partir deste endereço. Tente de novo mais tarde.",
});

const refreshLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: limitFromEnv("RATE_LIMIT_REFRESH_MAX", 60),
});

authRoutes.post("/register", registerLimiter, validate(registerSchema), authController.register);
authRoutes.post("/login", loginLimiter, validate(loginSchema), authController.login);
authRoutes.post("/demo", demoLimiter, authController.demo);
authRoutes.post("/refresh", refreshLimiter, authController.refresh);
authRoutes.post("/logout", authController.logout);
