import type { z } from "zod";
import type {
    createOrderSchema,
    updateOrderSchema,
    orderListQuerySchema,
    cancelOrderSchema,
} from "@/lib/validators/order.validator";

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
