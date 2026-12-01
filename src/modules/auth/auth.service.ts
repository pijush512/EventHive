import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db.js";
import { AppError } from "../../utils/app-error.js";
import type { LoginInput, SignupInput } from "./auth.interface.js";

type ExpiresInValue = NonNullable<SignOptions["expiresIn"]>;

const signToken = (payload: { id: number; role: string }): string => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not defined in .env");
  }

  const expiresIn: ExpiresInValue =
    (process.env.JWT_EXPIRES_IN as ExpiresInValue) || "7d";

  return jwt.sign(payload, jwtSecret, { expiresIn });
};

export const signupUser = async (payload: SignupInput) => {
  const normalizedEmail = payload.email.toLowerCase();
  const role = payload.role ?? "attendee";

  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [normalizedEmail],
  );

  if (existingUser.rowCount && existingUser.rowCount > 0) {
    throw new AppError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(payload.password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [payload.name, normalizedEmail, hashedPassword, role],
  );

  const user = result.rows[0];
  const token = signToken({ id: user.id, role: user.role });

  return { user, token };
};

export const loginUser = async (payload: LoginInput) => {
  const normalizedEmail = payload.email.toLowerCase();

  const result = await pool.query(
    "SELECT id, name, email, password, role, created_at, updated_at FROM users WHERE email = $1",
    [normalizedEmail],
  );

  const userWithPassword = result.rows[0];
  if (!userWithPassword) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(
    payload.password,
    userWithPassword.password,
  );

  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password");
  }

  const { password: _password, ...user } = userWithPassword;
  const token = signToken({ id: user.id, role: user.role });

  return { user, token };
};
