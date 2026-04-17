import { z } from "zod";

export const signupSchema = z.object({
    email: z.string().email("올바른 이메일을 입력해주세요"),
    password: z
        .string()
        .min(8, "비밀번호는 8자 이상이어야 합니다")
        .max(100),
    name: z.string().min(1, "이름을 입력해주세요").max(100),
    role: z.enum(["client", "end_user"], {
        message: "올바른 역할을 선택해주세요",
    }),
    distributorId: z.number().int().positive().optional(),
});

export const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

export const verifyEmailSchema = z.object({
    token: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
    email: z.string().email(),
});

export const resetPasswordSchema = z.object({
    token: z.string().min(1),
    password: z.string().min(8).max(100),
});

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
