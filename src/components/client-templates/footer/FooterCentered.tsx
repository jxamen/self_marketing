"use client";

import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useClientTheme } from "@/components/client/ClientThemeHead";

export function FooterCentered() {
    const distributor = useDistributor();
    const theme = useClientTheme();
    const brandName = theme.brandName || distributor.name;
    const year = new Date().getFullYear();
    const logoUrl = theme.logoKey
        ? `/api/v1/hq/distributors/${distributor.id}/design-upload?key=${encodeURIComponent(theme.logoKey)}`
        : "";

    return (
        <footer style={{ paddingTop: "calc(var(--layout-footer-p, 1rem) * 2)", paddingBottom: "calc(var(--layout-footer-p, 1rem) * 2)" }} className="border-t border-border bg-background text-center">
            <div className="flex flex-col items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {logoUrl && <img src={logoUrl} alt="" className="h-8 w-8 object-contain" />}
                <p className="text-[15px] font-semibold text-heading">{brandName}</p>
                {theme.siteDescription && (
                    <p className="text-[13px] text-foreground-secondary">{theme.siteDescription}</p>
                )}
                <p className="mt-3 text-[12px] text-muted">Copyright &copy; {year} {brandName}. All Rights Reserved.</p>
            </div>
        </footer>
    );
}
