"use client";

import { FaqAdminList } from "@/components/notice/FaqAdminList";

export default function DistributorFaqsPage() {
    return <FaqAdminList apiUrl="/api/v1/distributor/faqs" title="FAQ 관리" subtitle="클라이언트에게 제공할 FAQ를 관리합니다" />;
}
