"use client";

import { NoticeReadList } from "@/components/notice/NoticeReadList";

export default function ClientNoticesPage() {
    return <NoticeReadList apiUrl="/api/v1/client/notices" title="공지사항" subtitle="새로운 소식을 확인하세요" />;
}
