"use client";

export type NoticeItem = {
    id: number;
    title: string;
    content?: string;
    isPinned?: number;
    publishedAt: string | null;
    createdAt: string;
};

export type FaqItem = {
    id: number;
    category: string | null;
    question: string;
    answer: string;
};

export const formatShortDate = (iso: string | null) => {
    if (!iso) return "";
    const dt = new Date(iso);
    return `${String(dt.getFullYear()).slice(2)}.${String(dt.getMonth() + 1).padStart(2, "0")}.${String(dt.getDate()).padStart(2, "0")}`;
};
