import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { protect, signToken } from "../middleware/auth.js";
import { HttpError, asyncHandler } from "../utils.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Public sign-up always creates a SUPPLIER. Admins are created with `npm run seed`.
router.post("/signup", asyncHandler(async (req, res) => {
  const { companyName, email, password } = req.body;
  if (!companyName?.trim()) throw new HttpError(400, "Company name is required.");
  if (!EMAIL_RE.test(email || "")) throw new HttpError(400, "Enter a valid email address.");
  if (!password || password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");

  if (await User.findOne({ email: email.toLowerCase() })) throw new HttpError(409, "An account with this email already exists.");

  const user = await User.create({
    companyName,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: "SUPPLIER",
  });
  res.status(201).json({ token: signToken(user), user });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = email && (await User.findOne({ email: String(email).toLowerCase() }));
  // Same message for unknown email and wrong password, so emails cannot be probed.
  if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
    throw new HttpError(401, "Incorrect email or password.");
  }
  res.json({ token: signToken(user), user });
}));

router.get("/me", protect, (req, res) => res.json({ user: req.user }));

export default router;
