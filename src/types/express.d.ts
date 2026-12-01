import type { UserRole } from "../modules/auth/auth.interface.js";

export interface JwtUserPayload {
  id: number;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}
