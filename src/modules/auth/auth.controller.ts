import type { NextFunction, Request, Response } from "express";
import { loginUser, signupUser } from "./auth.service.js";
import { loginSchema, signupSchema } from "./auth.validation.js";
import { AppError } from "../../utils/app-error.js";

const formatValidationMessage = (
  issues: Array<{ path: PropertyKey[]; message: string }>,
) =>
  issues
    .map((issue) => {
      const field = issue.path.map(String).join(".");
      return field ? `${field}: ${issue.message}` : issue.message;
    })
    .join(", ") || "Validation Error";

export const signupController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      next(new AppError(400, formatValidationMessage(parsed.error.issues)));
      return;
    }

    const data = await signupUser(parsed.data);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      next(new AppError(400, formatValidationMessage(parsed.error.issues)));
      return;
    }

    const data = await loginUser(parsed.data);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data,
    });
  } catch (error) {
    next(error);
  }
};
