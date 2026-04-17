import type { z } from "zod";
import type {
    distributorListQuerySchema,
    createDistributorSchema,
    updateDistributorSchema,
    setDistributorProductSchema,
} from "@/lib/validators/distributor.validator";

export type DistributorListQuery = z.infer<typeof distributorListQuerySchema>;
export type CreateDistributorInput = z.infer<typeof createDistributorSchema>;
export type UpdateDistributorInput = z.infer<typeof updateDistributorSchema>;
export type SetDistributorProductInput = z.infer<typeof setDistributorProductSchema>;
