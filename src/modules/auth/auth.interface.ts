export type UserRole = "attendee" | "organizer";

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
} 

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date | string;
  updated_at: Date | string;
}
