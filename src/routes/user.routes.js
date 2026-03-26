
import { Router } from "express";
import { uploadCoverPicture, uploadProfilePicture, removeProfileImage, getProfile } from "../controllers/user.controller.js";
import { auth } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

router.post("/cover", auth, upload.array("coverImages", 2), uploadCoverPicture);
router.post("/profile-image", auth, upload.single("profileImage"), uploadProfilePicture);
router.delete("/profile-image", auth, removeProfileImage);
router.get("/:id", auth, getProfile);

export default router;