import { z } from "zod";

export const eventIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "Event id must be a positive integer")
    .transform(Number),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required"),
  date: z
    .string()
    .trim()
    .min(1, "Date is required")
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Invalid date format",
    }),
  location: z.string().trim().min(1, "Location is required"),
  total_seats: z
    .number()
    .int("total_seats must be an integer")
    .positive("total_seats must be greater than 0"),
  price: z
    .number()
    .min(0, "price must be 0 or greater")
    .refine((val) => Number.isFinite(val), {
      message: "Invalid price",
    }),
});

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").optional(),
    description: z
      .string()
      .trim()
      .min(1, "Description cannot be empty")
      .optional(),
    category: z.string().trim().min(1, "Category cannot be empty").optional(),
    date: z
      .string()
      .trim()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Invalid date format",
      })
      .optional(),
    location: z.string().trim().min(1, "Location cannot be empty").optional(),
    total_seats: z
      .number()
      .int("total_seats must be an integer")
      .positive("total_seats must be greater than 0")
      .optional(),
    price: z
      .number()
      .min(0, "price must be 0 or greater")
      .refine((val) => Number.isFinite(val), {
        message: "Invalid price",
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  }); 
