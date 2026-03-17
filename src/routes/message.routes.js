
import { Router } from "express";
import { sendMessage, getMyMessages, searchMessages } from "../controllers/message.controller.js";
import { auth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", auth, sendMessage);
router.get("/", auth, getMyMessages);
router.get("/search", auth, searchMessages);

export default router;