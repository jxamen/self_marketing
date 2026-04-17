"use client";

import { FaqReadList } from "@/components/notice/FaqReadList";

export default function ClientFaqsPage() {
    return <FaqReadList apiUrl="/api/v1/client/faqs" title="자주 묻는 질문" subtitle="궁금한 점을 확인하세요" />;
}
