import { z } from "zod";

export const noticeListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().max(100).optional(),
    publishedOnly: z.coerce.boolean().optional(),
});

export const createNoticeSchema = z.object({
    title: z.string().min(1).max(200),
    content: z.string().min(1).max(20000),
    isPinned: z.boolean().optional(),
    isPublished: z.boolean().optional(),
});

export const updateNoticeSchema = z.object({
    title: z.string().min(1).max(200).optional(),
    content: z.string().min(1).max(20000).optional(),
    isPinned: z.boolean().optional(),
    isPublished: z.boolean().optional(),
});

export const faqListQuerySchema = z.object({
    search: z.string().max(100).optional(),
    publishedOnly: z.coerce.boolean().optional(),
});

export const createFaqSchema = z.object({
    category: z.string().max(50).nullable().optional(),
    question: z.string().min(1).max(500),
    answer: z.string().min(1).max(20000),
    sortOrder: z.number().int().min(0).optional(),
    isPublished: z.boolean().optional(),
});

export const updateFaqSchema = createFaqSchema.partial();
