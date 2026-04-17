import type { z } from "zod";
import type {
    createProductSchema,
    updateProductSchema,
    productListQuerySchema,
    createSubTypeSchema,
    updateSubTypeSchema,
    productFieldSchema,
    createFieldGroupSchema,
    updateFieldGroupSchema,
} from "@/lib/validators/product.validator";

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
export type CreateSubTypeInput = z.infer<typeof createSubTypeSchema>;
export type UpdateSubTypeInput = z.infer<typeof updateSubTypeSchema>;
export type ProductFieldInput = z.infer<typeof productFieldSchema>;
export type CreateFieldGroupInput = z.infer<typeof createFieldGroupSchema>;
export type UpdateFieldGroupInput = z.infer<typeof updateFieldGroupSchema>;
