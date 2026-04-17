import { headers } from "next/headers";
import { eq, and } from "drizzle-orm";
import type { Metadata } from "next";
import { getEnv } from "@/lib/env";
import { distributors } from "@/lib/db/schema/distributors";
import { DistributorProvider, type DistributorInfo } from "@/lib/contexts/DistributorContext";
import { AliasMapProvider } from "@/lib/contexts/AliasMapContext";
import { UrlAliasService } from "@/lib/services/url-alias/url-alias.service";
import { ClientShell } from "./ClientShell";

// 디자인 설정 변경 시 캐싱 없이 항상 최신 데이터 사용
export const dynamic = "force-dynamic";

async function getDistributor() {
    const { db } = await getEnv();
    const headerList = await headers();
    const host = headerList.get("host") ?? "";

    let distributor = await db
        .select().from(distributors)
        .where(and(eq(distributors.domain, host), eq(distributors.status, "active")))
        .get();

    if (!distributor && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) {
        distributor = await db.select().from(distributors).where(eq(distributors.status, "active")).get();
    }

    return distributor;
}

export async function generateMetadata(): Promise<Metadata> {
    const distributor = await getDistributor();

    let siteTitle = "셀프마케팅";
    let siteDescription = "셀프마케팅 서비스";
    let faviconUrl: string | undefined;

    if (distributor?.themeJson) {
        try {
            const theme = JSON.parse(distributor.themeJson) as Record<string, string>;
            if (theme.siteTitle) siteTitle = theme.siteTitle;
            else if (theme.brandName) siteTitle = theme.brandName;
            if (theme.siteDescription) siteDescription = theme.siteDescription;
            if (theme.faviconKey) faviconUrl = `/api/v1/hq/distributors/${distributor.id}/design-upload?key=${encodeURIComponent(theme.faviconKey)}`;
        } catch { /* skip */ }
    } else if (distributor) {
        siteTitle = distributor.name;
    }

    return {
        title: siteTitle,
        description: siteDescription,
        ...(faviconUrl && { icons: { icon: faviconUrl } }),
    };
}

export default async function ClientLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const distributor = await getDistributor();

    if (!distributor) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="text-center">
                    <h1 className="text-2xl font-semibold text-heading">서비스를 찾을 수 없습니다</h1>
                    <p className="mt-2 text-foreground-secondary">올바른 주소로 접속해주세요.</p>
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

    const { db } = await getEnv();
    const aliasMap = await new UrlAliasService(db).getAliasMap(distributor.id);

    return (
        <DistributorProvider distributor={info}>
            <AliasMapProvider map={aliasMap} section="client">
                <ClientShell>{children}</ClientShell>
            </AliasMapProvider>
        </DistributorProvider>
    );
}
