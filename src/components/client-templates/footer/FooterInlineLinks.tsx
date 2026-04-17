"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useClientTheme } from "@/components/client/ClientThemeHead";

export function FooterInlineLinks() {
    const distributor = useDistributor();
    const theme = useClientTheme();
    const brandName = theme.brandName || distributor.name;
    const year = new Date().getFullYear();

    return (
        <footer style={{ paddingTop: "var(--layout-footer-p, 1rem)", paddingBottom: "var(--layout-footer-p, 1rem)" }} className="border-t border-border bg-background px-6">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 text-[12px]">
                <p className="font-semibold text-heading">{brandName}</p>
                <Link href="/products" className="text-foreground-secondary hover:text-primary">상품</Link>
                <Link href="/orders" className="text-foreground-secondary hover:text-primary">주문내역</Link>
                <Link href="/wallet" className="text-foreground-secondary hover:text-primary">포인트</Link>
                <Link href="/profile" className="text-foreground-secondary hover:text-primary">내 정보</Link>
                <p className="ml-auto text-muted">&copy; {year} {brandName}</p>
            </div>
        </footer>
    );
}
