import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  register,
  verifyEmail,
  resendVerificationEmail,
  login,
  logout,
  getMe,
} from "../controllers/auth.controller.js";
const router = Router();
router.post("/register", register);
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, getMe);

export default router;
