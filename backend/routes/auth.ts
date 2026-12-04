// ------------------------------------------------------------
// routes/auth.ts
// Contains signup, login, profile editing, and account deletion API routes.
// ------------------------------------------------------------

import { Router, type Request, type Response } from "express";
import User from "../models/User";
import type {
  ApiResponse,
  DeleteAccountBody,
  EditProfileBody,
  LoginBody,
  SignupBody,
} from "../../shared/types";

const router = Router();

// Request<{}, ApiResponse, SignupBody> means:
//   {}          -> no URL params
//   ApiResponse -> the type of data we send back
//   SignupBody  -> the type of data in req.body
// Now TypeScript knows req.body.name exists, and checks what we send in res.json()

// ===================== SIGNUP =====================
router.post(
  "/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      // Partial<> = fields might be missing, because the browser could send anything
      const { name, email, dept, password } = req.body;

      // 1. Check that all fields are filled
      if (!name || !email || !dept || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }

      // 2. Check if the email is already registered
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      // 3. Hash (scramble) the password before saving it
      //    Bun.password is built into Bun - it uses the strong "argon2" algorithm
      const hashedPassword = await Bun.password.hash(password);

      // 4. Save the new user in MongoDB
      const user = await User.create({ name, email, dept, password: hashedPassword });

      // 5. Send a success reply (never send the password back!)
      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== LOGIN =====================
router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const { email, password } = req.body;

      // 1. Check that both fields are filled
      if (!email || !password) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }

      // 2. Find the user by email
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 3. Compare the typed password with the saved hash
      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 4. Success!
      res.json({
        message: `Welcome back, ${user.name}!`,
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== DELETE ACCOUNT =====================
const deleteAccount = async (
  req: Request<{}, ApiResponse, Partial<DeleteAccountBody>>,
  res: Response<ApiResponse>
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: "Please enter your password to delete your account." });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await Bun.password.verify(password, user.password))) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    await User.deleteOne({ _id: user._id });
    res.json({ message: "Your account has been deleted." });
  } catch (err) {
    console.error("Account deletion error:", err);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

router.delete("/account", deleteAccount);
router.post("/account/delete", deleteAccount);

// ===================== EDIT PROFILE =====================
router.post(
  "/profile/edit",
  async (req: Request<{}, ApiResponse, Partial<EditProfileBody>>, res: Response<ApiResponse>) => {
    try {
      const { currentEmail, password, name, email, dept } = req.body;

      if (!currentEmail || !password || !name?.trim() || !email?.trim() || !dept?.trim()) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      const user = await User.findOne({ email: currentEmail.toLowerCase() });
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        res.status(409).json({ message: "That email is already in use." });
        return;
      }

      user.name = name.trim();
      user.email = normalizedEmail;
      user.dept = dept.trim();
      await user.save();

      res.json({
        message: "Profile updated successfully.",
        user: { id: user._id.toString(), name: user.name, email: user.email, dept: user.dept },
      });
    } catch (err) {
      console.error("Profile update error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

export default router;
