import type { TemplateSlot } from "@/lib/templates/client-templates";

/** 템플릿 슬롯별 미리보기 썸네일 — 순수 JSX (외부 상태 참조 없음) */
export function TemplateThumbnail({ slot, id }: { slot: TemplateSlot; id: string }) {
    const box = "rounded-md border border-border bg-background-secondary";
    if (slot === "header") {
        if (id === "centered") {
            return (
                <div className={`flex h-14 items-center justify-between px-2 ${box}`}>
                    <div className="h-2 w-6 rounded bg-border" />
                    <div className="h-2.5 w-12 rounded bg-heading/70" />
                    <div className="flex gap-1"><div className="h-2 w-4 rounded bg-border" /><div className="h-3 w-3 rounded-full bg-primary" /></div>
                </div>
            );
        }
        if (id === "brand-solid") {
            return (
                <div className="flex h-14 items-center justify-between rounded-md bg-primary px-2">
                    <div className="h-2.5 w-12 rounded bg-white/80" />
                    <div className="flex gap-1"><div className="h-2.5 w-8 rounded bg-white/30" /><div className="h-3 w-3 rounded-full bg-white/50" /></div>
                </div>
            );
        }
        if (id === "gradient") {
            return (
                <div className="flex h-14 items-center justify-between rounded-md bg-gradient-to-r from-primary via-primary-hover to-primary px-2">
                    <div className="h-2.5 w-12 rounded bg-white/80" />
                    <div className="flex gap-1"><div className="h-3 w-10 rounded-full bg-white/30" /><div className="h-3 w-3 rounded-full bg-white/40" /></div>
                </div>
            );
        }
        if (id === "glass") {
            return (
                <div className="relative h-14 overflow-hidden rounded-md">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/30 to-primary/10" />
                    <div className="absolute inset-0 flex items-center justify-between border-b border-white/30 bg-white/50 px-2 backdrop-blur">
                        <div className="h-2.5 w-12 rounded bg-heading/70" />
                        <div className="flex gap-1"><div className="h-3 w-10 rounded-full border border-primary/30 bg-white/50" /><div className="h-3 w-3 rounded-full bg-primary/30" /></div>
                    </div>
                </div>
            );
        }
        if (id === "compact") {
            return (
                <div className={`flex h-10 items-center justify-between px-2 ${box}`}>
                    <div className="h-1.5 w-10 rounded bg-heading/70" />
                    <div className="flex gap-1"><div className="h-1.5 w-6 rounded bg-border" /><div className="h-2.5 w-2.5 rounded-full bg-primary" /></div>
                </div>
            );
        }
        return (
            <div className={`flex h-14 items-center justify-between px-2 ${box}`}>
                <div className="h-2.5 w-14 rounded bg-heading/70" />
                <div className="flex gap-1"><div className="h-2 w-6 rounded bg-border" /><div className="h-3 w-3 rounded-full bg-primary" /></div>
            </div>
        );
    }
    if (slot === "lnb") {
        if (id === "icon-only") {
            return (
                <div className="flex h-20 gap-1">
                    <div className="flex w-6 flex-col gap-1 rounded-md border border-border bg-background-secondary p-1">
                        {[0,1,2,3].map((i) => <div key={i} className={`h-3 rounded ${i === 0 ? "bg-primary/60" : "bg-border"}`} />)}
                    </div>
                    <div className="flex-1 rounded-md bg-background-secondary/50" />
                </div>
            );
        }
        if (id === "grouped-card") {
            return (
                <div className="flex h-20 gap-1">
                    <div className="flex w-12 flex-col gap-1">
                        <div className="rounded border border-border bg-background p-1">
                            <div className="h-1.5 rounded bg-primary/60" /><div className="mt-0.5 h-1.5 rounded bg-border" />
                        </div>
                        <div className="rounded border border-border bg-background p-1">
                            <div className="h-1.5 rounded bg-border" />
                        </div>
                    </div>
                    <div className="flex-1 rounded-md bg-background-secondary/50" />
                </div>
            );
        }
        if (id === "dark") {
            return (
                <div className="flex h-20 gap-1">
                    <div className="flex w-12 flex-col gap-1 rounded-md bg-slate-900 p-1">
                        <div className="h-1.5 rounded bg-slate-700" />
                        <div className="h-1.5 rounded bg-white" />
                        <div className="h-1.5 rounded bg-slate-700" />
                        <div className="h-1.5 rounded bg-slate-700" />
                    </div>
                    <div className="flex-1 rounded-md bg-background-secondary/50" />
                </div>
            );
        }
        if (id === "floating") {
            return (
                <div className="flex h-20 gap-1 p-1">
                    <div className="flex w-12 flex-col gap-1 rounded-lg bg-background shadow-md ring-1 ring-border p-1">
                        <div className="h-1.5 rounded bg-primary" />
                        {[0,1,2].map((i) => <div key={i} className="h-1.5 rounded bg-border" />)}
                    </div>
                    <div className="flex-1 rounded-md bg-background-secondary/50" />
                </div>
            );
        }
        if (id === "minimal") {
            return (
                <div className="flex h-20 gap-1">
                    <div className="flex w-12 flex-col gap-1.5 p-1">
                        <div className="flex items-center gap-1"><div className="h-2.5 w-0.5 rounded bg-primary" /><div className="h-1.5 flex-1 rounded bg-primary/70" /></div>
                        {[0,1,2].map((i) => <div key={i} className="flex items-center gap-1"><div className="h-2.5 w-0.5" /><div className="h-1.5 flex-1 rounded bg-border" /></div>)}
                    </div>
                    <div className="flex-1 rounded-md bg-background-secondary/50" />
                </div>
            );
        }
        return (
            <div className="flex h-20 gap-1">
                <div className="flex w-12 flex-col gap-1 rounded-md border border-border bg-background-secondary p-1">
                    <div className="h-1.5 rounded bg-primary/60" />
                    {[0,1,2].map((i) => <div key={i} className="h-1.5 rounded bg-border" />)}
                </div>
                <div className="flex-1 rounded-md bg-background-secondary/50" />
            </div>
        );
    }
    // footer
    if (slot === "footer") {
        if (id === "none") {
            return (
                <div className="flex h-14 items-center justify-center rounded-md border border-dashed border-border bg-background-secondary/50 text-[11px] text-muted">
                    푸터 없음
                </div>
            );
        }
        if (id === "multi-column") {
            return (
                <div className="h-14 rounded-md border border-border bg-background-secondary p-1.5">
                    <div className="grid grid-cols-3 gap-1">
                        <div className="space-y-0.5"><div className="h-1.5 w-8 rounded bg-heading/60" /><div className="h-1 rounded bg-border" /></div>
                        <div className="space-y-0.5"><div className="h-1 w-6 rounded bg-border" /><div className="h-1 rounded bg-border" /></div>
                        <div className="space-y-0.5"><div className="h-1 w-6 rounded bg-border" /><div className="h-1 rounded bg-border" /></div>
                    </div>
                    <div className="mt-1 h-px w-full bg-border" />
                </div>
            );
        }
        if (id === "centered") {
            return (
                <div className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-md border border-border bg-background">
                    <div className="h-2 w-10 rounded bg-heading/60" />
                    <div className="h-1 w-16 rounded bg-border" />
                    <div className="mt-1 h-0.5 w-20 rounded bg-border/60" />
                </div>
            );
        }
        if (id === "inline-links") {
            return (
                <div className="flex h-14 items-center gap-1.5 rounded-md border border-border bg-background px-2">
                    <div className="h-1.5 w-8 rounded bg-heading/60" />
                    <div className="h-1.5 w-5 rounded bg-border" />
                    <div className="h-1.5 w-5 rounded bg-border" />
                    <div className="h-1.5 w-5 rounded bg-border" />
                    <div className="ml-auto h-1 w-8 rounded bg-border/60" />
                </div>
            );
        }
        if (id === "dark") {
            return (
                <div className="h-14 rounded-md bg-slate-900 p-1.5">
                    <div className="grid grid-cols-3 gap-1">
                        <div className="space-y-0.5"><div className="h-1.5 w-8 rounded bg-white/80" /><div className="h-1 rounded bg-slate-700" /></div>
                        <div className="space-y-0.5"><div className="h-1 w-6 rounded bg-slate-700" /><div className="h-1 rounded bg-slate-700" /></div>
                        <div className="space-y-0.5"><div className="h-1 w-6 rounded bg-slate-700" /><div className="h-1 rounded bg-slate-700" /></div>
                    </div>
                </div>
            );
        }
        return (
            <div className="flex h-14 items-center justify-center rounded-md border border-border bg-background-secondary px-2">
                <div className="h-1.5 w-24 rounded bg-border" />
            </div>
        );
    }
    // login
    if (slot === "login") {
        if (id === "minimal") {
            return (
                <div className="flex h-24 flex-col items-center justify-center gap-1 rounded-md border border-border bg-background">
                    <div className="h-2 w-8 rounded bg-heading/60" />
                    <div className="mt-2 h-0.5 w-20 rounded bg-border" />
                    <div className="h-0.5 w-20 rounded bg-border" />
                    <div className="mt-1 h-2 w-16 rounded-full bg-primary/60" />
                </div>
            );
        }
        if (id === "full-gradient") {
            return (
                <div className="flex h-24 items-center justify-center rounded-md bg-gradient-to-br from-primary via-primary-hover to-primary/80 p-2">
                    <div className="w-full space-y-1">
                        <div className="h-2 w-6 rounded bg-white/60 mx-auto" />
                        <div className="mt-2 h-2.5 rounded bg-white/20" />
                        <div className="h-2.5 rounded bg-white/20" />
                        <div className="h-2.5 rounded bg-white/80" />
                    </div>
                </div>
            );
        }
        if (id === "dark") {
            return (
                <div className="flex h-24 items-center justify-center rounded-md bg-slate-950 p-2">
                    <div className="w-full rounded-md border border-slate-800 bg-slate-900 p-2 space-y-0.5">
                        <div className="h-2 w-6 rounded bg-white/80 mx-auto" />
                        <div className="mt-1 h-2 rounded bg-slate-700" />
                        <div className="h-2 rounded bg-slate-700" />
                        <div className="h-2 rounded bg-primary/70" />
                    </div>
                </div>
            );
        }
        if (id === "split") {
            return (
                <div className="grid h-24 grid-cols-2 gap-1">
                    <div className="rounded-md bg-gradient-to-br from-primary to-primary-hover" />
                    <div className="rounded-md border border-border bg-background-secondary p-2">
                        <div className="h-2 w-8 rounded bg-border" />
                        <div className="mt-1 h-3 rounded bg-border/60" />
                        <div className="mt-0.5 h-3 rounded bg-border/60" />
                        <div className="mt-1 h-3 rounded bg-primary/60" />
                    </div>
                </div>
            );
        }
        if (id === "card-centered") {
            return (
                <div className="flex h-24 items-center justify-center rounded-md bg-gradient-to-br from-primary/10 to-primary/5 p-2">
                    <div className="w-full rounded-md border border-border bg-background p-2 shadow-sm">
                        <div className="mx-auto h-2 w-6 rounded bg-primary/60" />
                        <div className="mt-1 h-2.5 rounded bg-border/60" />
                        <div className="mt-0.5 h-2.5 rounded bg-border/60" />
                        <div className="mt-1 h-2.5 rounded bg-primary/70" />
                    </div>
                </div>
            );
        }
        return (
            <div className="h-24 rounded-md border border-border bg-background-secondary p-2">
                <div className="h-2 w-10 rounded bg-heading/70" />
                <div className="mt-2 h-3 rounded bg-border/60" />
                <div className="mt-1 h-3 rounded bg-border/60" />
                <div className="mt-1.5 flex justify-end"><div className="h-3 w-10 rounded bg-primary/60" /></div>
            </div>
        );
    }
    // register
    if (slot === "register") {
        if (id === "stepped") {
            return (
                <div className="h-24 rounded-md border border-border bg-background p-2">
                    <div className="mb-1.5 flex items-center gap-0.5">
                        <div className="h-3 w-3 rounded-full bg-primary text-[8px]" />
                        <div className="h-0.5 flex-1 bg-primary/40" />
                        <div className="h-3 w-3 rounded-full bg-primary/30" />
                        <div className="h-0.5 flex-1 bg-border" />
                        <div className="h-3 w-3 rounded-full bg-border" />
                    </div>
                    <div className="rounded border border-border bg-background-secondary/50 p-1 space-y-0.5">
                        <div className="h-1.5 rounded bg-border/60" /><div className="h-1.5 rounded bg-border/60" />
                    </div>
                </div>
            );
        }
        if (id === "minimal") {
            return (
                <div className="flex h-24 flex-col items-center justify-center gap-0.5 rounded-md border border-border bg-background">
                    <div className="h-2 w-8 rounded bg-heading/60" />
                    <div className="mt-1 h-0.5 w-20 rounded bg-border" />
                    <div className="h-0.5 w-20 rounded bg-border" />
                    <div className="h-0.5 w-20 rounded bg-border" />
                    <div className="h-0.5 w-20 rounded bg-border" />
                    <div className="mt-1 h-2 w-16 rounded-full bg-primary/60" />
                </div>
            );
        }
        if (id === "dark") {
            return (
                <div className="flex h-24 items-center justify-center rounded-md bg-slate-950 p-1.5">
                    <div className="w-full rounded-md border border-slate-800 bg-slate-900 p-1.5 space-y-0.5">
                        <div className="h-1.5 w-6 rounded bg-white/80 mx-auto" />
                        <div className="mt-1 h-1.5 rounded bg-slate-700" />
                        <div className="h-1.5 rounded bg-slate-700" />
                        <div className="h-1.5 rounded bg-slate-700" />
                        <div className="h-1.5 rounded bg-primary/70" />
                    </div>
                </div>
            );
        }
        if (id === "split") {
            return (
                <div className="grid h-24 grid-cols-2 gap-1">
                    <div className="rounded-md bg-gradient-to-br from-primary to-primary-hover p-2">
                        <div className="h-1.5 w-6 rounded bg-white/80" />
                        <div className="mt-1 h-2 w-10 rounded bg-white/60" />
                        <div className="mt-2 space-y-0.5"><div className="h-1 w-8 rounded bg-white/40" /><div className="h-1 w-10 rounded bg-white/40" /></div>
                    </div>
                    <div className="rounded-md border border-border bg-background-secondary p-1.5 space-y-1">
                        <div className="h-2 rounded bg-border/60" /><div className="h-2 rounded bg-border/60" /><div className="h-2 rounded bg-border/60" /><div className="h-2 rounded bg-primary/60" />
                    </div>
                </div>
            );
        }
        if (id === "card-centered") {
            return (
                <div className="flex h-24 items-center justify-center rounded-md bg-gradient-to-br from-primary/10 to-primary/5 p-1.5">
                    <div className="w-full rounded-md border border-border bg-background p-1.5 shadow-sm space-y-0.5">
                        <div className="mx-auto h-1.5 w-6 rounded bg-primary/60" />
                        <div className="h-1.5 rounded bg-border/60" />
                        <div className="h-1.5 rounded bg-border/60" />
                        <div className="h-1.5 rounded bg-border/60" />
                        <div className="h-1.5 rounded bg-primary/70" />
                    </div>
                </div>
            );
        }
        return (
            <div className="h-24 rounded-md border border-border bg-background-secondary p-2">
                <div className="h-2 w-10 rounded bg-heading/70" />
                <div className="mt-1.5 space-y-0.5"><div className="h-1.5 rounded bg-border/60" /><div className="h-1.5 rounded bg-border/60" /><div className="h-1.5 rounded bg-border/60" /></div>
                <div className="mt-1.5 flex justify-end"><div className="h-2 w-8 rounded bg-primary/60" /></div>
            </div>
        );
    }
    // products
    if (slot === "products") {
        if (id === "card-grid") {
            return (
                <div className="grid grid-cols-3 gap-1">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-6 rounded border border-border bg-background-secondary p-0.5">
                            <div className="h-1 rounded bg-border" />
                            <div className="mt-0.5 h-1 rounded bg-primary/60" />
                        </div>
                    ))}
                </div>
            );
        }
        if (id === "compact-list") {
            return (
                <div className="space-y-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-1 rounded border border-border bg-background-secondary px-1 py-0.5">
                            <div className="h-1.5 w-6 rounded bg-border" />
                            <div className="h-1.5 flex-1 rounded bg-heading/40" />
                            <div className="h-1.5 w-8 rounded bg-primary/60" />
                        </div>
                    ))}
                </div>
            );
        }
        return (
            <div className="space-y-0.5">
                <div className="h-3 rounded bg-background-secondary" />
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-1 rounded bg-background-secondary/50 px-1 py-0.5">
                        <div className="h-1 flex-1 rounded bg-border" />
                        <div className="h-1 w-6 rounded bg-border" />
                    </div>
                ))}
            </div>
        );
    }
    // orders
    if (slot === "orders") {
        if (id === "timeline") {
            return (
                <div className="space-y-1 pl-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="relative rounded border border-border bg-background-secondary p-1">
                            <span className="absolute -left-[0.9rem] top-1.5 h-2 w-2 rounded-full bg-primary" />
                            <div className="h-1 w-8 rounded bg-border" />
                            <div className="mt-0.5 h-1 rounded bg-heading/40" />
                        </div>
                    ))}
                </div>
            );
        }
        if (id === "compact") {
            return (
                <div className="space-y-0.5">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-1 rounded bg-background-secondary/50 px-1 py-0.5">
                            <div className="h-1 w-4 rounded bg-border" />
                            <div className="h-1 flex-1 rounded bg-heading/40" />
                            <div className="h-1 w-6 rounded bg-border" />
                        </div>
                    ))}
                </div>
            );
        }
        return (
            <div className="space-y-0.5">
                <div className="h-3 rounded bg-background-secondary" />
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-2 rounded bg-background-secondary/50" />
                ))}
            </div>
        );
    }
    // wallet
    if (slot === "wallet") {
        if (id === "dashboard") {
            return (
                <div className="space-y-1">
                    <div className="flex gap-1">
                        <div className="flex-1 rounded bg-gradient-to-br from-primary to-primary-hover h-6" />
                        <div className="w-1/3 space-y-0.5">
                            <div className="h-2.5 rounded bg-border" />
                            <div className="h-2.5 rounded bg-border" />
                        </div>
                    </div>
                    <div className="space-y-0.5">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="h-1.5 rounded bg-background-secondary" />
                        ))}
                    </div>
                </div>
            );
        }
        if (id === "compact") {
            return (
                <div className="space-y-0.5">
                    <div className="flex items-center gap-1 rounded border border-border bg-background-secondary px-1 py-1">
                        <div className="h-1.5 w-10 rounded bg-heading/70" />
                        <div className="h-1 w-6 rounded bg-border" />
                        <div className="h-1 w-6 rounded bg-border" />
                    </div>
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="h-1.5 rounded bg-background-secondary/50" />
                    ))}
                </div>
            );
        }
        return (
            <div className="space-y-1">
                <div className="grid grid-cols-4 gap-0.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-3 rounded bg-background-secondary" />
                    ))}
                </div>
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-1.5 rounded bg-background-secondary/50" />
                ))}
            </div>
        );
    }
    // order-form
    if (slot === "order-form") {
        if (id === "stacked") {
            return (
                <div className="space-y-1">
                    <div className="h-3 rounded bg-background-secondary" />
                    <div className="h-6 rounded bg-background-secondary" />
                    <div className="h-4 rounded border border-border bg-background-secondary" />
                </div>
            );
        }
        if (id === "summary-top") {
            return (
                <div className="space-y-1">
                    <div className="h-5 rounded bg-gradient-to-br from-primary to-primary-hover" />
                    <div className="h-6 rounded bg-background-secondary" />
                    <div className="h-2.5 rounded bg-primary/60" />
                </div>
            );
        }
        return (
            <div className="grid grid-cols-5 gap-1">
                <div className="col-span-3 space-y-1">
                    <div className="h-2 rounded bg-background-secondary" />
                    <div className="h-6 rounded bg-background-secondary" />
                </div>
                <div className="col-span-2 rounded border border-border bg-background-secondary" />
            </div>
        );
    }
    // charge
    if (slot === "charge") {
        if (id === "card-list") {
            return (
                <div className="space-y-1">
                    <div className="h-5 rounded bg-gradient-to-br from-primary to-primary-hover" />
                    <div className="grid grid-cols-2 gap-1">
                        {[0,1,2,3].map((i) => <div key={i} className="h-4 rounded border border-border bg-background-secondary" />)}
                    </div>
                </div>
            );
        }
        if (id === "compact") {
            return (
                <div className="space-y-0.5">
                    <div className="h-2 rounded border border-border bg-background-secondary" />
                    {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-1.5 rounded bg-background-secondary/50" />)}
                </div>
            );
        }
        return (
            <div className="space-y-1">
                <div className="grid grid-cols-3 gap-1">
                    {[0,1,2].map((i) => <div key={i} className="h-3 rounded bg-background-secondary" />)}
                </div>
                <div className="h-2 rounded bg-background-secondary" />
                {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-1.5 rounded bg-background-secondary/50" />)}
            </div>
        );
    }
    // profile
    if (slot === "profile") {
        if (id === "tabbed") {
            return (
                <div className="space-y-1">
                    <div className="flex gap-1"><div className="h-2 w-6 rounded bg-primary" /><div className="h-2 w-6 rounded bg-border" /><div className="h-2 w-6 rounded bg-border" /></div>
                    <div className="h-10 rounded border border-border bg-background-secondary" />
                </div>
            );
        }
        if (id === "sidebar") {
            return (
                <div className="flex gap-1">
                    <div className="flex w-10 flex-col gap-1">
                        <div className="h-3 rounded bg-primary/60" />
                        <div className="h-3 rounded bg-border" />
                        <div className="h-3 rounded bg-border" />
                    </div>
                    <div className="flex-1 rounded border border-border bg-background-secondary" />
                </div>
            );
        }
        return (
            <div className="space-y-1">
                <div className="h-4 rounded bg-background-secondary" />
                <div className="h-4 rounded bg-background-secondary" />
                <div className="h-3 rounded bg-background-secondary" />
            </div>
        );
    }
    // fallback
    return (
        <div className="space-y-1">
            <div className="grid grid-cols-4 gap-1"><div className="h-5 rounded bg-border" /><div className="h-5 rounded bg-border" /><div className="h-5 rounded bg-border" /><div className="h-5 rounded bg-primary/60" /></div>
            <div className="h-8 rounded bg-background-secondary" />
        </div>
    );
}
