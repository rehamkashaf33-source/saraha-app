import { Router } from "express";
import {
  register, login, verifyOTP, refreshToken,
  loginConfirm, enable2FA, verify2FA,
  updatePassword, forgetPassword, resetPassword
} from "../controllers/auth.controller.js";
import { auth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", register);
router.post("/verify-otp", verifyOTP);
router.post("/login", login);
router.post("/login-confirm", loginConfirm);
router.post("/refresh-token", refreshToken);
router.post("/enable-2fa", auth, enable2FA);
router.post("/verify-2fa", auth, verify2FA);
router.put("/update-password", auth, updatePassword);
router.post("/forget-password", forgetPassword);
router.post("/reset-password/:token", resetPassword);

export default router;