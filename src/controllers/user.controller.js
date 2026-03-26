import User from "../models/user.model.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


export const uploadCoverPicture = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const newImages = req.files.map(f => f.filename);
        const total = user.coverImages.length + newImages.length;

        if (total !== 2) {
            
            newImages.forEach(f => {
                const filePath = path.join(__dirname, "../../uploads", f);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });
            return res.status(400).json({
                message: `Total cover images must be exactly 2. You have ${user.coverImages.length} existing + ${newImages.length} new = ${total}`
            });
        }

        user.coverImages = [...user.coverImages, ...newImages];
        await user.save();
        res.json({ message: "Cover pictures uploaded", coverImages: user.coverImages });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const uploadProfilePicture = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        if (!req.file) return res.status(400).json({ message: "No image uploaded" });

        
        if (user.profileImage) {
            user.gallery.push(user.profileImage);
        }

        user.profileImage = req.file.filename;
        await user.save();

        res.json({ message: "Profile picture updated", profileImage: user.profileImage });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const removeProfileImage = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        if (!user.profileImage) return res.status(400).json({ message: "No profile image to delete" });

      
        const filePath = path.join(__dirname, "../../uploads", user.profileImage);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

        user.profileImage = null;
        await user.save();

        res.json({ message: "Profile image deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const getProfile = async (req, res) => {
    try {
        const profileUser = await User.findById(req.params.id);
        if (!profileUser) return res.status(404).json({ message: "User not found" });

      
        profileUser.visitCount += 1;
        await profileUser.save();

        const loggedInUser = await User.findById(req.user.id);
        const isAdmin = loggedInUser.role === "admin";

        const response = {
            name: profileUser.name,
            profileImage: profileUser.profileImage,
            coverImages: profileUser.coverImages,
        };

        
        if (isAdmin) {
            response.visitCount = profileUser.visitCount;
        }

        res.json(response);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};