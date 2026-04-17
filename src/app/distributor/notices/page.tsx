"use client";

import { NoticeAdminList } from "@/components/notice/NoticeAdminList";

export default function DistributorNoticesPage() {
    return <NoticeAdminList apiUrl="/api/v1/distributor/notices" title="공지사항 관리" subtitle="클라이언트에게 발행할 공지를 관리합니다" />;
}
