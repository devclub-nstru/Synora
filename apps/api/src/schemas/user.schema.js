import { z } from "zod";

export const updateUserSchema = z.object({
  name: z.string().min(2).max(150).optional(),
  bio: z.string().max(1000).optional(),
  skills: z
    .array(z.string().trim().min(1).max(60))
    .max(50)
    .refine(
      (skills) =>
        new Set(skills.map((skill) => skill.toLowerCase())).size ===
        skills.length,
      {
        message: "Skills must be unique",
      },
    )
    .optional(),
  imageUrl: z.string().url().optional(),
  achievements: z.array(z.string()).optional(),
  socialLinks: z.record(z.string(), z.string().url()).optional(),
});
