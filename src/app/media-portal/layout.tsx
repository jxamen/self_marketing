import type { Metadata } from "next";
import { MediaPortalShell } from "./MediaPortalShell";

// 인증/세션 기반이므로 prerender 스킵
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "매체 포탈",
    description: "매체사 리포트 및 API 연동",
};

export default function MediaPortalLayout({ children }: { children: React.ReactNode }) {
    return <MediaPortalShell>{children}</MediaPortalShell>;
}
