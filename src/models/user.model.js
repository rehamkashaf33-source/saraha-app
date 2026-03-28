import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: String,
    email: {
        type: String,
        unique: true
    },
    password: String,
    isVerified: {
        type: Boolean,
        default: false
    },
    otp: String,
    otpExpire: Date,
    profileImage: String,
    coverImages: { type: [String], default: [] },
    gallery: { type: [String], default: [] },
    visitCount: { type: Number, default: 0 },
    role: { type: String, default: "user" },


    failedLoginAttempts: { type: Number, default: 0 },
    bannedUntil: { type: Date, default: null },
    twoFactorEnabled: { type: Boolean, default: false }

}, { timestamps: true });

export default mongoose.model("User", userSchema);