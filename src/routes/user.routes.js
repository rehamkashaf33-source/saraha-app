
// import { Router } from "express";
// import { auth } from "../middlewares/auth.middleware.js";
// import { upload } from "../middlewares/multer.middleware.js";
// import { uploadImage, getProfile } from "../controllers/user.controller.js";

// const router = Router();


// router.get("/profile", auth, getProfile);

// router.post("/upload", auth, upload.single("image"), uploadImage);

// export default router;
import { Router } from "express";
import { auth } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import { uploadImage, getProfile } from "../controllers/user.controller.js";

const router = Router();

router.post("/upload", auth, upload.single("image"), uploadImage);
router.get("/profile", auth, getProfile);

export default router;