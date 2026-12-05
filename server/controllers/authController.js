import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
});

const isValidEmail = (email) =>
  email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const registerUser = async (req, res) => {
  try {
    const { name, email: rawEmail, password } = req.body || {};

    if (typeof name !== "string") {
      return res.status(400).json({ success: false, message: "Name must be a string" });
    }

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 50 characters",
      });
    }

    if (typeof rawEmail !== "string") {
      return res.status(400).json({ success: false, message: "Email must be a string" });
    }

    const email = rawEmail.trim().toLowerCase();
    if (email.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Email must be 254 characters or fewer",
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    if (typeof password !== "string" || password.length < 8 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must be between 8 and 72 characters",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name: trimmedName, email, password: hashedPassword });

    res.status(201).json({
      success: true,
      message: "Account created",
      token: generateToken(user._id),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("registerUser failed:", error);
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email: rawEmail, password } = req.body || {};

    if (typeof rawEmail !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email must be a string",
      });
    }

    const email = rawEmail.trim().toLowerCase();
    if (email.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Email must be 254 characters or fewer",
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }
    if (typeof password !== "string" || password.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Password must be a non-empty string",
      });
    }

    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      token: generateToken(user._id),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("loginUser failed:", error);
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};