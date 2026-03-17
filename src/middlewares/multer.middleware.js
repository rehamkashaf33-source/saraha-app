import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// لازم نحسب __dirname في ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// مسار مجلد رفع الصور
const uploadDir = path.join(__dirname, "uploads");

// لو المجلد مش موجود، اعمل مجلد
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// إعداد التخزين
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

// فلتر للملفات (صور فقط)
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    } else {
        cb(new Error("Only image files are allowed"), false);
    }
};

// حد أقصى لحجم الصورة 5MB
export const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });