import { HttpError } from "../utils.js";

export const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err.name === "ValidationError") return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(" ") });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id." });
  if (err.code === 11000) return res.status(409).json({ message: "That record already exists." });
  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "File is too large (max 25 MB)." : err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server." });
}
