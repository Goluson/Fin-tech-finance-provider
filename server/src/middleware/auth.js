import jwt from "jsonwebtoken";
import config from "../config.js";
import User from "../models/User.js";
import { HttpError, asyncHandler } from "../utils.js";

export const signToken = (user) => jwt.sign({ sub: user._id.toString() }, config.jwtSecret, { expiresIn: config.jwtExpires });

// Verifies the Bearer token and loads the user. The role always comes from the database, never from the token.
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Please sign in to continue.");

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, "Your session has expired. Please sign in again.");
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, "This account no longer exists.");
  req.user = user;
  next();
});

export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, "You do not have permission to do that."));
