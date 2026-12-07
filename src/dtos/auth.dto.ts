import { z } from "zod";

export const authSignUpSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.email().trim(),
    password: z.string().min(8).max(128),
    confirmPassword: z.string(),
    slug: z.string().trim().min(1).max(100).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password do not match",
    path: ["confirmPassword"],
  });

export const authSignInSchema = z.object({
  email: z.email().trim(),
  password: z.string().min(1, "Password is required"),
});

export type AuthSignInSchemaDto = z.infer<typeof authSignInSchema>;
export type AuthSignUpSchemaDto = z.infer<typeof authSignUpSchema>;
