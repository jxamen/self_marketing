import type { z } from "zod";
import type {
    mediaListQuerySchema,
    createMediaSchema,
    updateMediaSchema,
    payloadFieldSchema,
    productMediaMappingSchema,
} from "@/lib/validators/media.validator";

export type MediaListQuery = z.infer<typeof mediaListQuerySchema>;
export type CreateMediaInput = z.infer<typeof createMediaSchema>;
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;
export type PayloadFieldInput = z.infer<typeof payloadFieldSchema>;
export type ProductMediaMappingInput = z.infer<typeof productMediaMappingSchema>;
