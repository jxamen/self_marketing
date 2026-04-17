"use client";

import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useHeaderWidgetsConfig } from "@/lib/templates/useClientTemplates";
import { PointsWidget, UserWidget } from "@/components/client-templates/widgets/HeaderWidgets";

export function ClientHeader({
    sidebarOpen,
    onToggleSidebar,
    showMenuToggle = true,
}: {
    sidebarOpen: boolean;
    onToggleSidebar: () => void;
    showMenuToggle?: boolean;
}) {
    const distributor = useDistributor();
    const widgets = useHeaderWidgetsConfig();

    const showPoints = widgets.points.show && widgets.points.position === "header";
    const showUser = widgets.user.show && widgets.user.position === "header";

    return (
        <header style={{ height: "var(--layout-header-h, 3.5rem)" }} className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-border bg-header-bg px-4">
            <div className="flex items-center gap-3">
                {showMenuToggle && (
                    <button
                        onClick={onToggleSidebar}
                        className="rounded-lg p-2 text-foreground-secondary hover:bg-background-secondary"
                    >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            {sidebarOpen
                                ? <><path d="M4 5h12" /><path d="M4 10h12" /><path d="M4 15h12" /></>
                                : <><path d="M4 5h12" /><path d="M4 10h12" /><path d="M4 15h12" /></>}
                        </svg>
                    </button>
                )}
                <span className="text-[15px] font-semibold text-header-fg">{distributor.name}</span>
            </div>

            <div className="flex items-center gap-4">
                {showPoints && <PointsWidget style="header" />}
                {showUser && <UserWidget style="header" />}
            </div>
        </header>
    );
}
