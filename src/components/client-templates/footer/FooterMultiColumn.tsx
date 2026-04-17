"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useClientTheme } from "@/components/client/ClientThemeHead";

export function FooterMultiColumn() {
    const distributor = useDistributor();
    const theme = useClientTheme();
    const brandName = theme.brandName || distributor.name;
    const year = new Date().getFullYear();

    return (
        <footer className="border-t border-border bg-background-secondary">
            <div style={{ paddingTop: "calc(var(--layout-footer-p, 1rem) * 2)", paddingBottom: "calc(var(--layout-footer-p, 1rem) * 2)" }} className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 sm:grid-cols-3">
                <div>
                    <p className="text-[15px] font-semibold text-heading">{brandName}</p>
                    <p className="mt-2 text-[13px] text-foreground-secondary">
                        {theme.siteDescription || "리워드 마케팅 플랫폼"}
                    </p>
                    {distributor.contactEmail && (
                        <p className="mt-3 text-[12px] text-muted">{distributor.contactEmail}</p>
                    )}
                    {distributor.contactPhone && (
                        <p className="mt-0.5 text-[12px] text-muted">{distributor.contactPhone}</p>
                    )}
                </div>
                <div>
                    <p className="text-[13px] font-semibold text-heading">서비스</p>
                    <ul className="mt-3 space-y-1.5 text-[13px] text-foreground-secondary">
                        <li><Link href="/products" className="hover:text-primary">상품</Link></li>
                        <li><Link href="/orders" className="hover:text-primary">주문내역</Link></li>
                        <li><Link href="/wallet" className="hover:text-primary">포인트/지갑</Link></li>
                    </ul>
                </div>
                <div>
                    <p className="text-[13px] font-semibold text-heading">계정</p>
                    <ul className="mt-3 space-y-1.5 text-[13px] text-foreground-secondary">
                        <li><Link href="/profile" className="hover:text-primary">내 정보</Link></li>
                        <li><Link href="/charge" className="hover:text-primary">충전 관리</Link></li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-border px-6 py-4 text-center text-[12px] text-muted">
                Copyright &copy; {year} {brandName}. All Rights Reserved.
            </div>
        </footer>
    );
}
