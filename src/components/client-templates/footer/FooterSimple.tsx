"use client";

import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useClientTheme } from "@/components/client/ClientThemeHead";

export function FooterSimple() {
    const distributor = useDistributor();
    const theme = useClientTheme();
    const brandName = theme.brandName || distributor.name;
    const year = new Date().getFullYear();

    return (
        <footer style={{ paddingTop: "var(--layout-footer-p, 1rem)", paddingBottom: "var(--layout-footer-p, 1rem)" }} className="border-t border-border bg-background px-6 text-[12px] text-muted">
            <div className="mx-auto flex max-w-6xl items-center justify-between">
                <p>Copyright &copy; {year} {brandName}. All Rights Reserved.</p>
                <p className="tabular-nums text-muted/80">v1.0</p>
            </div>
        </footer>
    );
}
