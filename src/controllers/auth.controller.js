import dotenv from "dotenv";
dotenv.config();

import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { generateOTP } from "../utils/generateOTP.js";
import { sendEmail } from "../utils/sendEmail.js";

// ================= REGISTER =================
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields are required" });

    const exist = await User.findOne({ email });
    if (exist)
      return res.status(400).json({ message: "Email already exists" });

    const hash = bcrypt.hashSync(password, 8);
    const otp = generateOTP();

    const user = await User.create({
      name,
      email,
      password: hash,
      otp,
      otpExpire: Date.now() + 5 * 60 * 1000, // ✅ 5 minutes بدل الغلط
      isVerified: false
    });

    // ⚠️ لو الايميل مش شغال خلي ده مؤقت
    try {
      await sendEmail(email, otp);
    } catch (e) {
      console.log("Email not sent, OTP:", otp);
    }

    res.status(201).json({
      message: "User created, OTP sent to email",
      otp // ⚠️ عشان التجربة بس (امسحيها قبل التسليم)
    });

  } catch (error) {
    console.error("REGISTER ERROR:", error);
    res.status(500).json({ message: error.message });
  }
};

// ================= VERIFY OTP =================
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp)
      return res.status(400).json({ message: "Email and OTP are required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.isVerified)
      return res.status(400).json({ message: "Email already verified" });

    if (user.otp != otp) // ✅ خليها != عشان string/number
      return res.status(400).json({ message: "Invalid OTP" });

    if (user.otpExpire < Date.now())
      return res.status(400).json({ message: "OTP expired" });

    user.isVerified = true;
    user.otp = null;
    user.otpExpire = null;

    await user.save();

    res.json({ message: "Email verified successfully" });

  } catch (error) {
    console.error("VERIFY ERROR:", error);
    res.status(500).json({ message: error.message });
  }
};

// ================= LOGIN =================
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.isVerified)
      return res.status(403).json({ message: "Email not verified" });

    console.log("Entered password:", password);
    console.log("Hashed password:", user.password);

    const match = bcrypt.compareSync(password, user.password);

    if (!match) {
      return res.status(400).json({ message: "Wrong password" });
    }

    const accessToken = jwt.sign(
      { id: user._id },
      process.env.ACCESS_SECRET || "access123",
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      { id: user._id },
      process.env.REFRESH_SECRET || "refresh123",
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login success",
      accessToken,
      refreshToken
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);
    res.status(500).json({ message: error.message });
  }
};

// ================= REFRESH TOKEN =================
export const refreshToken = async (req, res, next) => {
  const tokenFromHeader = req.headers.refreshtoken

  try {
    if (!tokenFromHeader) {
      return res.status(400).json({ message: 'Refresh token required' })
    }

    const decoded = jwt.verify(
      tokenFromHeader,
      process.env.JWT_REFRESH_SECRET || 'your_refresh_secret_here',
    )

    const user = await User.findById(decoded.userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    const newAccessToken = jwt.sign(
      { id: user._id },
      process.env.JWT_ACCESS_SECRET || 'your_access_secret_here',
      { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' },
    )

    const newRefreshToken = jwt.sign(
      { id: user._id },
      process.env.JWT_REFRESH_SECRET || 'your_refresh_secret_here',
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d' },
    )

    res.status(200).json({
      message: 'Token refreshed successfully',
      tokens: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    })
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Refresh token expired. Please login again.',
      })
    }

    return res.status(401).json({
      message: 'Invalid refresh token',
    })
  }
}