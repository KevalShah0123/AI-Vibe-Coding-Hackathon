import mongoose from "mongoose";

/**
 * Central Express error handler — keep after all routes.
 * Maps Mongoose validation / duplicate key errors to HTTP responses.
 */
export function errorHandler(err, req, res, _next) {
  console.error(err);

  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.message === "Only .mp3 and .wav files are allowed") {
    return res.status(400).json({ message: err.message });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.code === 11000) {
    return res.status(400).json({ message: "Duplicate field value" });
  }

  const status = err.statusCode || 500;
  const message = err.message || "Server error";
  res.status(status).json({ message });
}

/** Async route wrapper — forwards rejected promises to next(err) */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
