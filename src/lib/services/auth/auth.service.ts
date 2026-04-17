import { eq } from "drizzle-orm";
import { users, emailVerificationTokens, refreshTokens } from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "@/lib/utils/password";
import { signJwt } from "@/lib/utils/jwt";
import { sha256 } from "@/lib/utils/crypto";
import type { Database } from "@/lib/db";
import type { SignupInput, LoginInput } from "@/lib/validators/auth.validator";

export class AuthService {
    constructor(
        private db: Database,
        private jwtSecret: string,
    ) {}

    /** 회원가입 — 사용자 생성 + 이메일 인증 토큰 발급 */
    async signup(input: SignupInput) {
        // 이메일 중복 체크
        const existing = await this.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, input.email))
            .get();

        if (existing) {
            throw new AuthError("EMAIL_EXISTS", "이미 등록된 이메일입니다");
        }

        // 비밀번호 해싱
        const passwordHash = await hashPassword(input.password);

        // 사용자 생성
        const result = await this.db
            .insert(users)
            .values({
                email: input.email,
                passwordHash,
                name: input.name,
                role: input.role,
                status: "pending_verification",
                distributorId: input.distributorId ?? null,
            })
            .returning({ id: users.id });

        const userId = result[0].id;

        // 이메일 인증 토큰 생성 (24시간 유효)
        const token = crypto.randomUUID();
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        await this.db.insert(emailVerificationTokens).values({
            userId,
            token,
            expiresAt,
        });

        return { userId, verificationToken: token };
    }

    /** 이메일 인증 — 토큰 확인 + 계정 활성화 */
    async verifyEmail(token: string) {
        const record = await this.db
            .select()
            .from(emailVerificationTokens)
            .where(eq(emailVerificationTokens.token, token))
            .get();

        if (!record) {
            throw new AuthError("INVALID_TOKEN", "유효하지 않은 인증 토큰입니다");
        }

        if (record.usedAt) {
            throw new AuthError("TOKEN_USED", "이미 사용된 토큰입니다");
        }

        if (new Date(record.expiresAt) < new Date()) {
            throw new AuthError("TOKEN_EXPIRED", "만료된 인증 토큰입니다");
        }

        // 토큰 사용 처리 + 사용자 활성화
        const now = new Date().toISOString();

        await this.db
            .update(emailVerificationTokens)
            .set({ usedAt: now })
            .where(eq(emailVerificationTokens.id, record.id));

        await this.db
            .update(users)
            .set({ emailVerifiedAt: now, status: "active", updatedAt: now })
            .where(eq(users.id, record.userId));

        return { userId: record.userId };
    }

    /** 로그인 — 이메일/비밀번호 검증 + JWT 발급 */
    async login(input: LoginInput) {
        const user = await this.db
            .select()
            .from(users)
            .where(eq(users.email, input.email))
            .get();

        if (!user) {
            throw new AuthError("INVALID_CREDENTIALS", "이메일 또는 비밀번호가 올바르지 않습니다");
        }

        // 이메일 인증 확인
        if (user.status === "pending_verification") {
            throw new AuthError("EMAIL_NOT_VERIFIED", "이메일 인증을 완료해주세요");
        }

        if (user.status === "suspended" || user.status === "blocked") {
            throw new AuthError("ACCOUNT_DISABLED", "비활성화된 계정입니다");
        }

        // 비밀번호 검증
        const valid = await verifyPassword(input.password, user.passwordHash);
        if (!valid) {
            throw new AuthError("INVALID_CREDENTIALS", "이메일 또는 비밀번호가 올바르지 않습니다");
        }

        // JWT 발급
        const tokenPayload = {
            sub: user.id,
            role: user.role,
            scope: {
                distributorId: user.distributorId ?? undefined,
                mediaId: user.mediaId ?? undefined,
            },
        };

        const accessToken = await signJwt(tokenPayload, this.jwtSecret, "access");
        const refreshToken = await signJwt(tokenPayload, this.jwtSecret, "refresh");

        // 리프레시 토큰 저장
        const tokenHash = await sha256(refreshToken);
        await this.db.insert(refreshTokens).values({
            userId: user.id,
            tokenHash,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

        // 마지막 로그인 시간 갱신
        await this.db
            .update(users)
            .set({ lastLoginAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
            .where(eq(users.id, user.id));

        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                permissionsJson: user.permissionsJson ?? null,
            },
        };
    }

    /** 초대 토큰으로 비밀번호 설정 + 계정 활성화 */
    async setupPasswordFromInvite(rawToken: string, newPassword: string) {
        const tokenHash = await sha256(rawToken);

        const record = await this.db
            .select()
            .from(emailVerificationTokens)
            .where(eq(emailVerificationTokens.token, tokenHash))
            .get();

        if (!record || record.type !== "invite") {
            throw new AuthError("INVALID_TOKEN", "유효하지 않은 초대 토큰입니다");
        }

        if (record.usedAt) {
            throw new AuthError("TOKEN_USED", "이미 사용된 토큰입니다");
        }

        if (new Date(record.expiresAt) < new Date()) {
            throw new AuthError("TOKEN_EXPIRED", "만료된 초대 토큰입니다. 관리자에게 재발송을 요청해주세요");
        }

        const passwordHash = await hashPassword(newPassword);
        const now = new Date().toISOString();

        await this.db
            .update(emailVerificationTokens)
            .set({ usedAt: now })
            .where(eq(emailVerificationTokens.id, record.id));

        await this.db
            .update(users)
            .set({
                passwordHash,
                status: "active",
                emailVerifiedAt: now,
                updatedAt: now,
            })
            .where(eq(users.id, record.userId));

        return { userId: record.userId };
    }

    /** 토큰 갱신 */
    async refresh(token: string) {
        const tokenHash = await sha256(token);

        const record = await this.db
            .select()
            .from(refreshTokens)
            .where(eq(refreshTokens.tokenHash, tokenHash))
            .get();

        if (!record || record.revokedAt) {
            throw new AuthError("INVALID_TOKEN", "유효하지 않은 토큰입니다");
        }

        if (new Date(record.expiresAt) < new Date()) {
            throw new AuthError("TOKEN_EXPIRED", "만료된 토큰입니다");
        }

        // 기존 토큰 폐기
        await this.db
            .update(refreshTokens)
            .set({ revokedAt: new Date().toISOString() })
            .where(eq(refreshTokens.id, record.id));

        // 사용자 조회
        const user = await this.db
            .select()
            .from(users)
            .where(eq(users.id, record.userId))
            .get();

        if (!user || user.status !== "active") {
            throw new AuthError("ACCOUNT_DISABLED", "비활성화된 계정입니다");
        }

        // 새 토큰 발급
        const tokenPayload = {
            sub: user.id,
            role: user.role,
            scope: {
                distributorId: user.distributorId ?? undefined,
                mediaId: user.mediaId ?? undefined,
            },
        };

        const newAccessToken = await signJwt(tokenPayload, this.jwtSecret, "access");
        const newRefreshToken = await signJwt(tokenPayload, this.jwtSecret, "refresh");

        const newTokenHash = await sha256(newRefreshToken);
        await this.db.insert(refreshTokens).values({
            userId: user.id,
            tokenHash: newTokenHash,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

        return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    }
}

/** 인증 관련 에러 */
export class AuthError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "AuthError";
    }
}
