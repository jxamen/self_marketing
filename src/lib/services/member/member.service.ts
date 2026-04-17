import { eq, and, like, or, desc, count, inArray, sql, type SQL } from "drizzle-orm";
import { users, emailVerificationTokens } from "@/lib/db/schema/auth";
import { clientBalances } from "@/lib/db/schema/charge";
import type { Database } from "@/lib/db";
import type {
    MemberListQuery, CreateMemberInput, UpdateMemberInput,
    StaffListQuery, CreateStaffInput, UpdateStaffInput,
} from "./member.types";
import { EXTERNAL_ROLES, INTERNAL_ROLES } from "@/lib/validators/member.validator";
import { hashPassword } from "@/lib/utils/password";
import { sha256 } from "@/lib/utils/crypto";

type UserRole = typeof users.$inferInsert["role"];
type UserStatus = NonNullable<typeof users.$inferInsert["status"]>;

export class MemberService {
    constructor(private db: Database) {}

    // ─── 공통 목록 조회 (역할 스코프 필터) ───

    private async listUsers(
        query: { page: number; perPage: number; role?: string; status?: string; search?: string; distributorId?: number },
        roleScope: readonly string[],
    ) {
        const { page, perPage, role, status, search, distributorId } = query;
        const offset = (page - 1) * perPage;

        const conditions: SQL[] = [inArray(users.role, roleScope as unknown as UserRole[])];
        if (role) conditions.push(eq(users.role, role as UserRole));
        if (status) conditions.push(eq(users.status, status as UserStatus));
        if (distributorId) conditions.push(eq(users.distributorId, distributorId));
        if (search) {
            conditions.push(
                or(
                    like(users.name, `%${search}%`),
                    like(users.email, `%${search}%`),
                )!,
            );
        }

        const where = and(...conditions);

        const [rows, totalResult] = await Promise.all([
            this.db
                .select({
                    id: users.id,
                    email: users.email,
                    name: users.name,
                    phone: users.phone,
                    role: users.role,
                    status: users.status,
                    businessLicenseKey: users.businessLicenseKey,
                    distributorId: users.distributorId,
                    mediaId: users.mediaId,
                    lastLoginAt: users.lastLoginAt,
                    createdAt: users.createdAt,
                    balance: clientBalances.available,
                })
                .from(users)
                .leftJoin(
                    clientBalances,
                    and(
                        eq(clientBalances.clientId, sql`CAST(${users.id} AS TEXT)`),
                        eq(clientBalances.clientType, sql`CASE WHEN ${users.role} = 'ds_admin' THEN 'distributor' ELSE 'client' END`),
                    ),
                )
                .where(where)
                .orderBy(desc(users.id))
                .limit(perPage)
                .offset(offset),
            this.db
                .select({ cnt: count() })
                .from(users)
                .where(where)
                .get(),
        ]);

        return {
            data: rows,
            total: totalResult?.cnt ?? 0,
            page,
            perPage,
        };
    }

    // ─── 회원 (외부 사용자) ───

    async listMembers(query: MemberListQuery) {
        return this.listUsers(query, EXTERNAL_ROLES);
    }

    async getMemberById(id: number) {
        const member = await this.db
            .select({
                id: users.id,
                email: users.email,
                name: users.name,
                phone: users.phone,
                role: users.role,
                status: users.status,
                permissionsJson: users.permissionsJson,
                distributorId: users.distributorId,
                mediaId: users.mediaId,
                emailVerifiedAt: users.emailVerifiedAt,
                lastLoginAt: users.lastLoginAt,
                createdAt: users.createdAt,
                updatedAt: users.updatedAt,
            })
            .from(users)
            .where(eq(users.id, id))
            .get();

        return member ?? null;
    }

    async createMember(input: CreateMemberInput) {
        return this.createUser({
            email: input.email,
            name: input.name,
            role: input.role,
            distributorId: input.distributorId ?? null,
            mediaId: input.mediaId ?? null,
        });
    }

    async updateMember(id: number, input: UpdateMemberInput) {
        return this.updateUser(id, input);
    }

    // ─── 직원 (내부 사용자) ───

    async listStaff(query: StaffListQuery) {
        return this.listUsers(query, INTERNAL_ROLES);
    }

    async getStaffById(id: number) {
        return this.getMemberById(id);
    }

    async createStaff(input: CreateStaffInput) {
        return this.createUser({
            email: input.email,
            name: input.name,
            role: input.role,
            distributorId: null,
            mediaId: null,
        });
    }

    async updateStaff(id: number, input: UpdateStaffInput) {
        return this.updateUser(id, input);
    }

    // ─── 공통: 생성 ───

    private async createUser(data: {
        email: string;
        name: string;
        role: string;
        distributorId: number | null;
        mediaId: number | null;
    }) {
        const existing = await this.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, data.email))
            .get();

        if (existing) {
            throw new MemberError("EMAIL_EXISTS", "이미 사용 중인 이메일입니다");
        }

        // 초대 시 로그인 불가능한 placeholder 비밀번호
        const placeholderPassword = crypto.randomUUID();
        const passwordHash = await hashPassword(placeholderPassword);

        const result = await this.db
            .insert(users)
            .values({
                email: data.email,
                name: data.name,
                role: data.role as UserRole,
                passwordHash,
                status: "pending_verification",
                distributorId: data.distributorId,
                mediaId: data.mediaId,
            })
            .returning({
                id: users.id,
                email: users.email,
                name: users.name,
                role: users.role,
                status: users.status,
                distributorId: users.distributorId,
                mediaId: users.mediaId,
                createdAt: users.createdAt,
            });

        const user = result[0];

        // 초대 토큰 생성 (72시간 유효)
        const rawToken = crypto.randomUUID();
        const tokenHash = await sha256(rawToken);
        const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

        await this.db.insert(emailVerificationTokens).values({
            userId: user.id,
            token: tokenHash,
            type: "invite",
            expiresAt,
        });

        return { ...user, invitationToken: rawToken };
    }

    // ─── 공통: 수정 ───

    private async updateUser(id: number, input: Record<string, unknown>) {
        const member = await this.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, id))
            .get();

        if (!member) {
            throw new MemberError("NOT_FOUND", "사용자를 찾을 수 없습니다");
        }

        const result = await this.db
            .update(users)
            .set({
                ...input,
                updatedAt: new Date().toISOString(),
            })
            .where(eq(users.id, id))
            .returning({
                id: users.id,
                email: users.email,
                name: users.name,
                role: users.role,
                status: users.status,
                distributorId: users.distributorId,
                mediaId: users.mediaId,
                updatedAt: users.updatedAt,
            });

        return result[0];
    }

    // ─── 공통: 정지 ───

    async suspendMember(id: number) {
        const member = await this.db
            .select({ id: users.id, status: users.status })
            .from(users)
            .where(eq(users.id, id))
            .get();

        if (!member) {
            throw new MemberError("NOT_FOUND", "사용자를 찾을 수 없습니다");
        }

        if (member.status === "suspended") {
            throw new MemberError("ALREADY_SUSPENDED", "이미 정지된 사용자입니다");
        }

        await this.db
            .update(users)
            .set({ status: "suspended", updatedAt: new Date().toISOString() })
            .where(eq(users.id, id));

        return { id };
    }
}

export class MemberError extends Error {
    constructor(
        public code: string,
        message: string,
    ) {
        super(message);
        this.name = "MemberError";
    }
}
