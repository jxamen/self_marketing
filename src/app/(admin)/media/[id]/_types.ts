import type { AdapterType, MediaStatus, OperationMode, SortMethod } from "@/lib/validators/media.validator";

export type MediaSource = {
    id: number;
    name: string;
    code: string;
    adapterType: AdapterType;
    apiEndpoint: string | null;
    apiKey: string | null;
    apiSecret: string | null;
    webhookUrl: string | null;
    hmacSecret: string | null;
    offerwall: number;
    fetchInterval: number;
    operationMode: OperationMode;
    allowedIps: string | null;
    managerUserId: number | null;
    status: MediaStatus;
};

export type ProductType = { code: string; name: string };

export type ProductSetting = {
    id: number;
    mediaId: number;
    subTypeCode: string;
    productTypeCode: string;
    apiEnabled: number;
    sortMethod: SortMethod;
    dailyMaxParticipation: number;
    rejoinLimitDays: number;
    unitPrice: number;
};

export type SubType = {
    id: number;
    code: string;
    name: string;
    productType: string;
    isActive: number;
};

export type SettingRow = {
    subTypeCode: string;
    productTypeCode: string;
    apiEnabled: number;
    sortMethod: SortMethod;
    dailyMaxParticipation: string;
    rejoinLimitDays: string;
    unitPrice: string;
};

export type LinkedProduct = {
    productId: number;
    weight: number;
    isActive: number;
    productTitle: string | null;
    productType: string | null;
    subTypeCode: string | null;
};

export type ProductField = { fieldKey: string; label: string };

export type TabMsg = { type: "error" | "success"; text: string } | null;
