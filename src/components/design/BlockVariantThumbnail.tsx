import type { DashboardBlockId } from "@/lib/templates/dashboard-blocks";

/** 대시보드 블록 variant 미리보기 썸네일 — 순수 JSX (외부 상태 참조 없음) */
export function BlockVariantThumbnail({ blockId, variantId }: { blockId: DashboardBlockId; variantId: string }) {
    const box = "rounded border border-border bg-background-secondary";

    if (blockId === "title") {
        if (variantId === "centered") return <div className={`flex h-8 items-center justify-center ${box}`}><div className="h-2.5 w-20 rounded bg-heading/70" /></div>;
        if (variantId === "label") return <div className={`flex h-8 items-center ${box} px-2`}><div className="h-1.5 w-10 rounded bg-muted/50" /></div>;
        return <div className={`flex h-8 items-center ${box} px-2`}><div className="h-2.5 w-20 rounded bg-heading/70" /></div>;
    }
    if (blockId === "subtitle") {
        if (variantId === "muted") return <div className={`flex h-6 items-center ${box} px-2`}><div className="h-1 w-24 rounded bg-muted/50" /></div>;
        if (variantId === "pill") return <div className="flex h-6 items-center"><div className="rounded-full border border-border bg-background-secondary px-3 py-0.5 text-[9px] text-muted">서브타이틀</div></div>;
        return <div className={`flex h-6 items-center ${box} px-2`}><div className="h-1.5 w-28 rounded bg-border" /></div>;
    }
    if (blockId === "banner") {
        const bg = variantId === "dark" ? "bg-slate-900" : variantId === "solid" ? "bg-primary" : "bg-gradient-to-br from-primary to-primary-hover";
        return (
            <div className={`h-16 rounded-md p-2 ${bg}`}>
                <div className="h-1.5 w-8 rounded bg-white/70" />
                <div className="mt-1 h-3 w-16 rounded bg-white" />
                <div className="mt-1 h-2 w-20 rounded bg-white/50" />
            </div>
        );
    }
    if (blockId === "balance-stats") {
        if (variantId === "big-hero") {
            return (
                <div className={`${box} p-2`}>
                    <div className="h-1.5 w-8 rounded bg-muted/60" />
                    <div className="mt-1 h-4 w-16 rounded bg-heading/70" />
                    <div className="mt-2 grid grid-cols-3 gap-1">{[0,1,2].map((i) => <div key={i} className="h-2 rounded bg-border" />)}</div>
                </div>
            );
        }
        if (variantId === "compact-row") {
            return (
                <div className={`flex h-12 items-center gap-2 ${box} px-2`}>
                    <div className="h-3 w-8 rounded bg-heading/70" />
                    <div className="h-px w-6 bg-border" />
                    <div className="h-2 w-8 rounded bg-border" />
                    <div className="h-2 w-8 rounded bg-border" />
                    <div className="ml-auto h-3 w-10 rounded bg-primary" />
                </div>
            );
        }
        return <div className="grid grid-cols-4 gap-1">{[0,1,2,3].map((i) => <div key={i} className={`h-10 ${i === 3 ? "bg-primary/20 rounded" : box}`} />)}</div>;
    }
    if (blockId === "quick-links") {
        if (variantId === "cards") return <div className="grid grid-cols-4 gap-1">{[0,1,2,3].map((i) => <div key={i} className={`h-10 ${box}`} />)}</div>;
        if (variantId === "pills") return <div className="flex h-10 items-center gap-1">{[0,1,2,3].map((i) => <div key={i} className="h-5 w-10 rounded-full bg-primary/15" />)}</div>;
        return <div className="flex h-10 items-center gap-1">{[0,1,2,3].map((i) => <div key={i} className={`h-5 w-10 ${box}`} />)}</div>;
    }
    if (blockId === "recent-orders") {
        if (variantId === "list") {
            return (
                <div className={`${box} p-1 space-y-0.5`}>
                    {[0,1,2].map((i) => (
                        <div key={i} className="flex items-center gap-1 rounded bg-background px-1 py-1">
                            <div className="h-1.5 flex-1 rounded bg-border" />
                            <div className="h-1.5 w-4 rounded-full bg-primary/30" />
                        </div>
                    ))}
                </div>
            );
        }
        if (variantId === "compact") {
            return <div className={`${box} p-0.5 space-y-0.5`}>{[0,1,2,3].map((i) => <div key={i} className="h-2 rounded bg-background" />)}</div>;
        }
        return (
            <div className={`${box} p-1`}>
                <div className="h-2 rounded bg-border" />
                {[0,1,2].map((i) => <div key={i} className="mt-0.5 h-2 rounded bg-background" />)}
            </div>
        );
    }
    if (blockId === "charge-summary") {
        if (variantId === "hero") {
            return (
                <div className="h-16 rounded-md bg-gradient-to-br from-success/80 to-success p-2">
                    <div className="h-1.5 w-8 rounded bg-white/70" />
                    <div className="mt-1 h-3 w-14 rounded bg-white" />
                    <div className="mt-2 h-2 w-10 rounded bg-white/50" />
                </div>
            );
        }
        if (variantId === "minimal") {
            return (
                <div className={`flex h-12 items-center justify-between ${box} px-2`}>
                    <div><div className="h-1 w-6 rounded bg-muted/60" /><div className="mt-0.5 h-2 w-10 rounded bg-success" /></div>
                    <div className="h-4 w-8 rounded bg-primary" />
                </div>
            );
        }
        return (
            <div className={`${box} p-1 space-y-1`}>
                <div className="h-2 w-10 rounded bg-heading/60" />
                <div className="grid grid-cols-2 gap-1"><div className="h-2 rounded bg-border" /><div className="h-2 rounded bg-border" /></div>
                <div className="h-3 rounded bg-primary/60" />
            </div>
        );
    }
    if (blockId === "point-activity") {
        if (variantId === "big-number") {
            return <div className={`flex h-16 flex-col items-center justify-center ${box}`}><div className="h-1 w-10 rounded bg-muted/60" /><div className="mt-1 h-5 w-14 rounded bg-heading/70" /></div>;
        }
        if (variantId === "card") {
            return <div className="h-16 rounded-md bg-primary p-2"><div className="h-1.5 w-10 rounded bg-white/70" /><div className="mt-1 h-3 w-14 rounded bg-white" /></div>;
        }
        return (
            <div className={`${box} p-1`}>
                <div className="h-1 w-8 rounded bg-muted/60" />
                <div className="mt-1 h-3 w-14 rounded bg-heading/70" />
                <div className="mt-2 h-1.5 rounded bg-border"><div className="h-full w-2/3 rounded bg-primary" /></div>
            </div>
        );
    }
    if (blockId === "products-highlight") {
        if (variantId === "list") {
            return (
                <div className={`${box} p-1 space-y-0.5`}>
                    {[0,1,2].map((i) => (
                        <div key={i} className="flex items-center gap-1 rounded bg-background px-1 py-1">
                            <div className="h-1.5 flex-1 rounded bg-border" />
                            <div className="h-1.5 w-6 rounded bg-primary/40" />
                        </div>
                    ))}
                </div>
            );
        }
        if (variantId === "compact") {
            return <div className={`${box} p-1 space-y-0.5`}>{[0,1,2].map((i) => <div key={i} className="h-2 rounded bg-background" />)}</div>;
        }
        return (
            <div className={`${box} p-1`}>
                <div className="grid grid-cols-3 gap-1">{[0,1,2].map((i) => <div key={i} className="h-10 rounded bg-background" />)}</div>
            </div>
        );
    }
    if (blockId === "notices") {
        if (variantId === "card") {
            return (
                <div className={`${box} p-1 space-y-1`}>
                    <div className="h-5 rounded bg-primary/15 p-1"><div className="h-1 w-4 rounded bg-primary/60" /></div>
                    <div className="h-1.5 rounded bg-border" />
                    <div className="h-1.5 rounded bg-border" />
                </div>
            );
        }
        if (variantId === "compact") {
            return (
                <div className="flex h-10 items-center gap-1 rounded border border-primary/30 bg-primary/5 px-2">
                    <div className="h-3 w-6 rounded-full bg-primary" />
                    <div className="h-1.5 flex-1 rounded bg-heading/70" />
                </div>
            );
        }
        return (
            <div className={`${box} p-1 space-y-0.5`}>
                {[0,1,2,3].map((i) => (
                    <div key={i} className="flex items-center gap-1 py-0.5">
                        <div className="h-1.5 flex-1 rounded bg-border" />
                        <div className="h-1 w-4 rounded bg-muted/50" />
                    </div>
                ))}
            </div>
        );
    }
    if (blockId === "faqs") {
        if (variantId === "accordion") {
            return (
                <div className={`${box} p-1 space-y-0.5`}>
                    <div className="flex items-center gap-1 rounded bg-primary/10 p-1"><span className="h-1.5 w-1.5 rounded-full bg-primary" /><div className="h-1.5 flex-1 rounded bg-heading/70" /></div>
                    <div className="h-3 rounded bg-background" />
                    <div className="flex items-center gap-1 p-1"><span className="h-1.5 w-1.5 rounded-full bg-border" /><div className="h-1.5 flex-1 rounded bg-border" /></div>
                </div>
            );
        }
        if (variantId === "grouped") {
            return (
                <div className={`${box} p-1 space-y-1`}>
                    <div><div className="h-1 w-5 rounded bg-muted/60" /><div className="mt-0.5 space-y-0.5"><div className="h-1.5 rounded bg-border" /><div className="h-1.5 rounded bg-border" /></div></div>
                    <div><div className="h-1 w-5 rounded bg-muted/60" /><div className="mt-0.5 h-1.5 rounded bg-border" /></div>
                </div>
            );
        }
        return (
            <div className={`${box} p-1 space-y-0.5`}>
                {[0,1,2,3].map((i) => (
                    <div key={i} className="flex items-center gap-1 py-0.5">
                        <span className="text-[7px] font-bold text-primary">Q.</span>
                        <div className="h-1.5 flex-1 rounded bg-border" />
                    </div>
                ))}
            </div>
        );
    }
    return <div className={`h-10 ${box}`} />;
}
