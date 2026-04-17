"use client";

import type { RefObject } from "react";

export type ProfileData = {
    id: number;
    email: string;
    name: string;
    phone: string | null;
    businessNumber: string | null;
    bankName: string | null;
    bankAccount: string | null;
    bankHolder: string | null;
    businessLicenseKey: string | null;
    createdAt: string;
};

export type ProfileViewProps = {
    profile: ProfileData | null;
    name: string; setName: (v: string) => void;
    phone: string; setPhone: (v: string) => void;
    businessNumber: string; setBusinessNumber: (v: string) => void;
    bankName: string; setBankName: (v: string) => void;
    bankAccount: string; setBankAccount: (v: string) => void;
    bankHolder: string; setBankHolder: (v: string) => void;
    bizLicenseKey: string;
    bizUploading: boolean;
    bizFileRef: RefObject<HTMLInputElement | null>;
    onBizUploadClick: () => void;
    fileUrl: (key: string) => string;
    formatDate: (d: string) => string;
};

export const BANK_LIST = [
    "KB국민은행", "신한은행", "우리은행", "하나은행", "SC제일은행",
    "한국씨티은행", "농협은행", "수협은행", "기업은행", "KDB산업은행",
    "카카오뱅크", "케이뱅크", "토스뱅크", "새마을금고", "신협",
    "우체국", "경남은행", "광주은행", "대구은행", "부산은행",
    "전북은행", "제주은행",
];
