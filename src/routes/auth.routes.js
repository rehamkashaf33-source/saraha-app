import { Router } from "express";
import { register, login, verifyOTP, refreshToken } from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", register);
router.post("/verify-otp", verifyOTP);
router.post("/login", login);
router.post("/refresh-token", refreshToken);

export default router;