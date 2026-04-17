"use client";

import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useHeaderWidgetsConfig, useTemplateColor } from "@/lib/templates/useClientTemplates";
import { shade } from "@/lib/templates/color-utils";
import { PointsWidget, UserWidget } from "@/components/client-templates/widgets/HeaderWidgets";

export function HeaderGradient({ onToggleSidebar, showMenuToggle = true }: { sidebarOpen: boolean; onToggleSidebar: () => void; showMenuToggle?: boolean }) {
    const distributor = useDistributor();
    const widgets = useHeaderWidgetsConfig();
    const color = useTemplateColor("header");
    const showPoints = widgets.points.show && widgets.points.position === "header";
    const showUser = widgets.user.show && widgets.user.position === "header";

    const customGradient = color ? `linear-gradient(to right, ${color}, ${shade(color, -15)}, ${color})` : undefined;

    return (
        <header
            style={{ height: "var(--layout-header-h, 3.5rem)", ...(customGradient ? { background: customGradient, color: "#ffffff" } : {}) }}
            className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 shadow-md ${color ? "" : "bg-gradient-to-r from-primary via-primary-hover to-primary text-primary-foreground"}`}
        >
            <div className="flex items-center gap-3">
                {showMenuToggle && (
                    <button onClick={onToggleSidebar} className="rounded-lg p-2 text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M4 5h12" /><path d="M4 10h12" /><path d="M4 15h12" /></svg>
                    </button>
                )}
                <span className="text-[15px] font-bold tracking-tight">{distributor.name}</span>
            </div>
            <div className="flex items-center gap-3">
                {showPoints && <PointsWidget style="header-light" />}
                {showUser && <UserWidget style="header-light" />}
            </div>
        </header>
    );
}
