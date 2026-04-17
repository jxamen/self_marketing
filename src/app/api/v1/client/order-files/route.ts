import { NextRequest } from "next/server";
import { handleOrderFieldUpload, handleOrderFieldDownload } from "@/lib/services/files/order-field-files.handler";

export const POST = (req: NextRequest) => handleOrderFieldUpload(req);
export const GET = (req: NextRequest) => handleOrderFieldDownload(req);
