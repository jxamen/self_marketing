import type { z } from "zod";
import type {
    memberListQuerySchema,
    createMemberSchema,
    updateMemberSchema,
    staffListQuerySchema,
    createStaffSchema,
    updateStaffSchema,
} from "@/lib/validators/member.validator";

export type MemberListQuery = z.infer<typeof memberListQuerySchema>;
export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

export type StaffListQuery = z.infer<typeof staffListQuerySchema>;
export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
