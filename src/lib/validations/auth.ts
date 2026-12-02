import { z } from "zod";

// Skema yang sama dipakai di form (client) dan server action / authorize (server).
export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi").max(50),
  password: z.string().min(1, "Password wajib diisi").max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
