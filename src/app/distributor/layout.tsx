import { headers } from "next/headers";
import { eq, and } from "drizzle-orm";
import type { Metadata } from "next";
import { getEnv } from "@/lib/env";
import { distributors } from "@/lib/db/schema/distributors";
import { DistributorProvider, type DistributorInfo } from "@/lib/contexts/DistributorContext";
import { AliasMapProvider } from "@/lib/contexts/AliasMapContext";
import { UrlAliasService } from "@/lib/services/url-alias/url-alias.service";
import { DistributorShell } from "./DistributorShell";

// 디자인 설정 변경 시 캐싱 없이 항상 최신 데이터 사용
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
    const { db } = await getEnv();
    const headerList = await headers();
    const host = headerList.get("host") ?? "";

    let distributor = await db.select().from(distributors)
        .where(and(eq(distributors.domain, host), eq(distributors.status, "active"))).get();

    if (!distributor && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) {
        distributor = await db.select().from(distributors).where(eq(distributors.status, "active")).get();
    }

    let brandName = distributor?.name ?? "총판";
    let siteTitle = `${brandName} — 총판 관리자`;
    let siteDescription = `${brandName} 총판 관리 페이지`;
    let faviconUrl: string | undefined;

    if (distributor?.themeJson) {
        try {
            const theme = JSON.parse(distributor.themeJson) as Record<string, string>;
            if (theme.brandName) brandName = theme.brandName;
            if (theme.siteTitle) siteTitle = theme.siteTitle;
            if (theme.siteDescription) siteDescription = theme.siteDescription;
            if (theme.faviconKey) faviconUrl = `/api/v1/files/${theme.faviconKey}`;
        } catch { /* skip */ }
    }

    return {
        title: siteTitle,
        description: siteDescription,
        ...(faviconUrl && { icons: { icon: faviconUrl } }),
    };
}

export default async function DistributorLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { db } = await getEnv();
    const headerList = await headers();
    const host = headerList.get("host") ?? "";

    // 도메인으로 총판 매칭
    let distributor = await db
        .select()
        .from(distributors)
        .where(and(eq(distributors.domain, host), eq(distributors.status, "active")))
        .get();

    // 로컬 fallback: localhost → 첫 번째 활성 총판
    if (!distributor && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) {
        distributor = await db
            .select()
            .from(distributors)
            .where(eq(distributors.status, "active"))
            .get();
    }

    if (!distributor) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="text-center">
                    <h1 className="text-2xl font-semibold text-heading">총판을 찾을 수 없습니다</h1>
                    <p className="mt-2 text-foreground-secondary">올바른 도메인으로 접속해주세요.</p>
                </div>
            </div>
        );
    }

    const info: DistributorInfo = {
        id: distributor.id,
        name: distributor.name,
        domain: distributor.domain,
        status: distributor.status,
        contactName: distributor.contactName,
        contactEmail: distributor.contactEmail,
        contactPhone: distributor.contactPhone,
        themeJson: distributor.themeJson,
    };

    const aliasMap = await new UrlAliasService(db).getAliasMap(distributor.id);

    return (
        <DistributorProvider distributor={info}>
            <AliasMapProvider map={aliasMap} section="distributor">
                <DistributorShell>{children}</DistributorShell>
            </AliasMapProvider>
        </DistributorProvider>
    );
}
