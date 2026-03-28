import dotenv from 'dotenv'
dotenv.config()
import User from '../models/user.model.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { generateOTP } from '../utils/generateOTP.js'
import { sendEmail } from '../utils/sendEmail.js'

//  REGISTER
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password)
      return res.status(400).json({ message: 'All fields are required' })
    const exist = await User.findOne({ email })
    if (exist) return res.status(400).json({ message: 'Email already exists' })
    const hash = bcrypt.hashSync(password, 8)
    const otp = generateOTP()
    const user = await User.create({
      name,
      email,
      password: hash,
      otp,
      otpExpire: Date.now() + 5 * 60 * 1000,
      isVerified: false,
    })
    try {
      await sendEmail(email, otp)
    } catch (e) {
      console.log('Email not sent, OTP:', otp)
    }
    res.status(201).json({ message: 'User created, OTP sent to email', otp })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

//  VERIFY OTP 
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body
    if (!email || !otp)
      return res.status(400).json({ message: 'Email and OTP are required' })
    const user = await User.findOne({ email })
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (user.isVerified)
      return res.status(400).json({ message: 'Email already verified' })
    if (user.otp != otp)
      return res.status(400).json({ message: 'Invalid OTP' })
    if (user.otpExpire < Date.now())
      return res.status(400).json({ message: 'OTP expired' })
    user.isVerified = true
    user.otp = null
    user.otpExpire = null
    await user.save()
    res.json({ message: 'Email verified successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// LOGIN (with Ban + 2FA) 
export const login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required' })

    const user = await User.findOne({ email })
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (!user.isVerified)
      return res.status(403).json({ message: 'Email not verified' })

    
    if (user.bannedUntil && user.bannedUntil > Date.now()) {
      const minutes = Math.ceil((user.bannedUntil - Date.now()) / 60000)
      return res.status(403).json({
        message: `Account temporarily banned. Try again in ${minutes} minute(s).`
      })
    }

    const match = bcrypt.compareSync(password, user.password)
    if (!match) {
      
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1
      if (user.failedLoginAttempts >= 5) {
        user.bannedUntil = Date.now() + 5 * 60 * 1000 
        user.failedLoginAttempts = 0
        await user.save()
        return res.status(403).json({ message: 'Too many failed attempts. Account banned for 5 minutes.' })
      }
      await user.save()
      return res.status(400).json({
        message: `Wrong password. ${5 - user.failedLoginAttempts} attempts remaining.`
      })
    }

    
    user.failedLoginAttempts = 0
    user.bannedUntil = null

    
    if (user.twoFactorEnabled) {
      const otp = generateOTP()
      user.otp = otp
      user.otpExpire = Date.now() + 5 * 60 * 1000
      await user.save()
      try {
        await sendEmail(email, otp)
      } catch (e) {
        console.log('2FA OTP:', otp)
      }
      return res.json({ message: '2FA OTP sent to email. Please verify.', otp })
    }

    await user.save()

    const accessToken = jwt.sign({ id: user._id }, process.env.JWT_ACCESS_SECRET || 'access123', { expiresIn: '15m' })
    const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET || 'refresh123', { expiresIn: '7d' })

    res.json({ message: 'Login success', accessToken, refreshToken })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

//  LOGIN CONFIRMATION (2FA) 
export const loginConfirm = async (req, res) => {
  try {
    const { email, otp } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (user.otp != otp)
      return res.status(400).json({ message: 'Invalid OTP' })
    if (user.otpExpire < Date.now())
      return res.status(400).json({ message: 'OTP expired' })

    user.otp = null
    user.otpExpire = null
    await user.save()

    const accessToken = jwt.sign({ id: user._id }, process.env.JWT_ACCESS_SECRET || 'access123', { expiresIn: '15m' })
    const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET || 'refresh123', { expiresIn: '7d' })

    res.json({ message: 'Login confirmed', accessToken, refreshToken })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

//  ENABLE 2FA 
export const enable2FA = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    const otp = generateOTP()
    user.otp = otp
    user.otpExpire = Date.now() + 5 * 60 * 1000
    await user.save()

    try {
      await sendEmail(user.email, otp)
    } catch (e) {
      console.log('2FA OTP:', otp)
    }

    res.json({ message: 'OTP sent to enable 2FA', otp })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// VERIFY 2FA 
export const verify2FA = async (req, res) => {
  try {
    const { otp } = req.body
    const user = await User.findById(req.user.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (user.otp != otp)
      return res.status(400).json({ message: 'Invalid OTP' })
    if (user.otpExpire < Date.now())
      return res.status(400).json({ message: 'OTP expired' })

    user.twoFactorEnabled = true
    user.otp = null
    user.otpExpire = null
    await user.save()

    res.json({ message: '2FA enabled successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

//  UPDATE PASSWORD 
export const updatePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body
    const user = await User.findById(req.user.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    const match = bcrypt.compareSync(oldPassword, user.password)
    if (!match) return res.status(400).json({ message: 'Wrong old password' })

    user.password = bcrypt.hashSync(newPassword, 8)
    await user.save()

    res.json({ message: 'Password updated successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// FORGET PASSWORD 
export const forgetPassword = async (req, res) => {
  try {
    const { email } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(404).json({ message: 'User not found' })

    const token = jwt.sign({ id: user._id }, process.env.JWT_ACCESS_SECRET || 'access123', { expiresIn: '15m' })
    const resetLink = `${process.env.BASE_URL || 'http://localhost:3000'}/auth/reset-password/${token}`

    try {
      await sendEmail(email, null, resetLink)
    } catch (e) {
      console.log('Reset link:', resetLink)
    }

    res.json({ message: 'Password reset link sent to email', resetLink })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

//  RESET PASSWORD 
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params
    const { newPassword } = req.body

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'access123')
    const user = await User.findById(decoded.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    user.password = bcrypt.hashSync(newPassword, 8)
    await user.save()

    res.json({ message: 'Password reset successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Invalid or expired token' })
  }
}

//  REFRESH TOKEN 
export const refreshToken = async (req, res) => {
  const tokenFromHeader = req.headers.refreshtoken
  try {
    if (!tokenFromHeader)
      return res.status(400).json({ message: 'Refresh token required' })

    const decoded = jwt.verify(tokenFromHeader, process.env.JWT_REFRESH_SECRET || 'refresh123')
    const user = await User.findById(decoded.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    const newAccessToken = jwt.sign({ id: user._id }, process.env.JWT_ACCESS_SECRET || 'access123', { expiresIn: '15m' })
    const newRefreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET || 'refresh123', { expiresIn: '7d' })

    res.status(200).json({ message: 'Token refreshed', tokens: { accessToken: newAccessToken, refreshToken: newRefreshToken } })
  } catch (error) {
    res.status(401).json({ message: 'Invalid or expired refresh token' })
  }
}