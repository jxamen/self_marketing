"use client";

import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useClientTheme } from "@/components/client/ClientThemeHead";

export function FooterDark() {
    const distributor = useDistributor();
    const theme = useClientTheme();
    const brandName = theme.brandName || distributor.name;
    const year = new Date().getFullYear();

    return (
        <footer className="bg-slate-900 text-slate-300">
            <div style={{ paddingTop: "calc(var(--layout-footer-p, 1rem) * 2.5)", paddingBottom: "calc(var(--layout-footer-p, 1rem) * 2.5)" }} className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 sm:grid-cols-3">
                <div>
                    <p className="text-[15px] font-semibold text-white">{brandName}</p>
                    <p className="mt-2 text-[13px] text-slate-400">
                        {theme.siteDescription || "리워드 마케팅 플랫폼"}
                    </p>
                </div>
                <div>
                    <p className="text-[13px] font-semibold text-white">서비스</p>
                    <ul className="mt-3 space-y-1.5 text-[13px]">
                        <li><Link href="/products" className="hover:text-white">상품</Link></li>
                        <li><Link href="/orders" className="hover:text-white">주문내역</Link></li>
                        <li><Link href="/wallet" className="hover:text-white">포인트/지갑</Link></li>
                    </ul>
                </div>
                <div>
                    <p className="text-[13px] font-semibold text-white">계정</p>
                    <ul className="mt-3 space-y-1.5 text-[13px]">
                        <li><Link href="/profile" className="hover:text-white">내 정보</Link></li>
                        <li><Link href="/charge" className="hover:text-white">충전 관리</Link></li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-slate-800 px-6 py-4 text-center text-[12px] text-slate-500">
                Copyright &copy; {year} {brandName}. All Rights Reserved.
            </div>
        </footer>
    );
}
