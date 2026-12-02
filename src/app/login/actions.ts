"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

export async function loginAction(values: LoginInput): Promise<{ error: string } | undefined> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return { error: "Username atau password tidak valid." };
  }

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Username atau password salah." };
    }
    // Redirect sukses dilempar sebagai error khusus Next.js; harus diteruskan.
    throw error;
  }
}
