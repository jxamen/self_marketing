"use client";

import Link from "next/link";
import type { LinkedProduct } from "../_types";

export function LinkedProductsTab({ linkedProducts }: { linkedProducts: LinkedProduct[] }) {
    return (
        <section className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                    <h2 className="text-[16px] font-medium text-heading">연결된 상품</h2>
                    <p className="mt-0.5 text-[13px] text-muted">상품 편집 페이지에서 &quot;노출 매체&quot;로 연결</p>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-5 py-3 text-left font-medium text-foreground-secondary">상품 ID</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">상품명</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">유형 / 세부유형</th>
                            <th className="px-4 py-3 text-right font-medium text-foreground-secondary">가중치</th>
                            <th className="px-4 py-3 text-center font-medium text-foreground-secondary">활성</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {linkedProducts.length === 0 ? (
                            <tr><td colSpan={5} className="px-5 py-10 text-center text-muted">연결된 상품이 없습니다</td></tr>
                        ) : linkedProducts.map((p) => (
                            <tr key={p.productId} className="transition-colors hover:bg-background-secondary">
                                <td className="px-5 py-3 tabular-nums text-muted">{p.productId}</td>
                                <td className="px-4 py-3 text-heading">
                                    <Link href={`/products/${p.productId}/edit`} className="hover:text-primary">{p.productTitle ?? "-"}</Link>
                                </td>
                                <td className="px-4 py-3 text-foreground-secondary">{p.productType ?? "-"}{p.subTypeCode ? ` / ${p.subTypeCode}` : ""}</td>
                                <td className="px-4 py-3 text-right tabular-nums text-foreground">{p.weight}%</td>
                                <td className="px-4 py-3 text-center">
                                    <span className={`text-[13px] font-medium ${p.isActive ? "text-success" : "text-muted"}`}>
                                        {p.isActive ? "활성" : "비활성"}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
