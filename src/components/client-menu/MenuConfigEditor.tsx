"use client";

import { useState } from "react";
import { DEFAULT_MENU_CONFIG, type MenuConfig, type MenuGroupConfig } from "@/lib/client-menu-config";
import { ALL_ICON_KEYS, ICON_CATALOG, ICON_LABELS, getIcon, type IconKey } from "@/lib/client-menu-icons";

type Props = {
    value: MenuConfig;
    onChange: (next: MenuConfig) => void;
};

function IconPicker({ current, onSelect, onClose }: { current: string | undefined; onSelect: (key: IconKey) => void; onClose: () => void }) {
    return (
        <div className="absolute left-0 top-full z-20 mt-1 w-[280px] rounded-lg border border-border bg-background p-2 shadow-lg">
            <div className="grid grid-cols-6 gap-1">
                {ALL_ICON_KEYS.map((k) => (
                    <button key={k}
                        onClick={() => { onSelect(k); onClose(); }}
                        title={ICON_LABELS[k]}
                        className={`flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-background-secondary ${current === k ? "bg-primary/10 text-primary" : ""}`}>
                        {ICON_CATALOG[k]}
                    </button>
                ))}
            </div>
            <button onClick={onClose}
                className="mt-1 w-full rounded-md px-2 py-1 text-[12px] text-muted hover:bg-background-secondary">닫기</button>
        </div>
    );
}

export function MenuConfigEditor({ value, onChange }: Props) {
    const [openIconPicker, setOpenIconPicker] = useState<string | null>(null);
    const updateGroup = (groupKey: string, patch: Partial<MenuGroupConfig>) => {
        onChange({
            groups: value.groups.map((g) => (g.key === groupKey ? { ...g, ...patch } : g)),
        });
    };

    const updateItemLabel = (groupKey: string, itemKey: string, label: string) => {
        onChange({
            groups: value.groups.map((g) =>
                g.key === groupKey
                    ? { ...g, items: g.items.map((i) => (i.key === itemKey ? { ...i, label } : i)) }
                    : g,
            ),
        });
    };

    const updateItemIcon = (groupKey: string, itemKey: string, iconKey: IconKey) => {
        onChange({
            groups: value.groups.map((g) =>
                g.key === groupKey
                    ? { ...g, items: g.items.map((i) => (i.key === itemKey ? { ...i, iconKey } : i)) }
                    : g,
            ),
        });
    };

    const updateItemVisible = (groupKey: string, itemKey: string, visible: boolean) => {
        onChange({
            groups: value.groups.map((g) =>
                g.key === groupKey
                    ? { ...g, items: g.items.map((i) => (i.key === itemKey ? { ...i, visible } : i)) }
                    : g,
            ),
        });
    };

    const moveItem = (groupKey: string, itemKey: string, direction: -1 | 1) => {
        onChange({
            groups: value.groups.map((g) => {
                if (g.key !== groupKey) return g;
                const sorted = [...g.items].sort((a, b) => a.order - b.order);
                const idx = sorted.findIndex((i) => i.key === itemKey);
                const to = idx + direction;
                if (idx < 0 || to < 0 || to >= sorted.length) return g;
                [sorted[idx], sorted[to]] = [sorted[to], sorted[idx]];
                return { ...g, items: sorted.map((i, n) => ({ ...i, order: n })) };
            }),
        });
    };

    const moveGroup = (groupKey: string, direction: -1 | 1) => {
        const sorted = [...value.groups].sort((a, b) => a.order - b.order);
        const idx = sorted.findIndex((g) => g.key === groupKey);
        const to = idx + direction;
        if (idx < 0 || to < 0 || to >= sorted.length) return;
        [sorted[idx], sorted[to]] = [sorted[to], sorted[idx]];
        onChange({ groups: sorted.map((g, n) => ({ ...g, order: n })) });
    };

    const resetGroup = (groupKey: string) => {
        const def = DEFAULT_MENU_CONFIG.groups.find((g) => g.key === groupKey);
        if (def) onChange({ groups: value.groups.map((g) => (g.key === groupKey ? { ...def } : g)) });
    };

    const resetAll = () => onChange(DEFAULT_MENU_CONFIG);

    const sortedGroups = [...value.groups].sort((a, b) => a.order - b.order);

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <p className="text-[13px] text-muted">그룹으로 묶기 · 그룹명 · 메뉴명 · 아이콘 · 순서를 설정합니다 (그룹 묶기 해제 시 앞 그룹과 플랫하게 이어집니다)</p>
                <button onClick={resetAll}
                    className="text-[13px] text-muted hover:text-error">전체 초기화</button>
            </div>

            {sortedGroups.map((group, gi) => {
                const sortedItems = [...group.items].sort((a, b) => a.order - b.order);
                const isHome = group.key === "home";
                return (
                    <div key={group.key}
                        className={`rounded-xl border border-border bg-background p-4 ${!group.enabled ? "opacity-60" : ""}`}>
                        {/* 그룹 헤더 */}
                        <div className="mb-3 flex flex-wrap items-center gap-3">
                            <label className="flex items-center gap-2 text-[13px] text-foreground" title="체크 해제 시 그룹 헤더를 숨기고 앞 그룹에 병합됩니다">
                                <input type="checkbox" checked={group.enabled}
                                    onChange={(e) => updateGroup(group.key, { enabled: e.target.checked })}
                                    className="h-4 w-4 rounded border-border" />
                                그룹으로 묶기
                            </label>
                            <div className="flex-1 min-w-[180px]">
                                <input type="text" value={group.title}
                                    onChange={(e) => updateGroup(group.key, { title: e.target.value })}
                                    placeholder={isHome ? "(제목 없음 — 비워두면 헤더 숨김)" : "그룹명"}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-medium text-heading outline-none focus:border-primary" />
                            </div>
                            <div className="flex items-center gap-1">
                                <button onClick={() => moveGroup(group.key, -1)} disabled={gi === 0}
                                    className="rounded border border-border px-2 py-1 text-[12px] text-muted hover:bg-background-secondary disabled:opacity-30">↑</button>
                                <button onClick={() => moveGroup(group.key, 1)} disabled={gi === sortedGroups.length - 1}
                                    className="rounded border border-border px-2 py-1 text-[12px] text-muted hover:bg-background-secondary disabled:opacity-30">↓</button>
                                <button onClick={() => resetGroup(group.key)}
                                    className="ml-2 rounded px-2 py-1 text-[12px] text-muted hover:text-error">초기화</button>
                            </div>
                        </div>

                        {/* 아이템 목록 */}
                        <div className="space-y-2 pl-6">
                            {sortedItems.map((item, ii) => {
                                const pickerId = `${group.key}:${item.key}`;
                                return (
                                <div key={item.key} className={`flex items-center gap-2 ${item.visible === false ? "opacity-50" : ""}`}>
                                    <input type="checkbox" checked={item.visible !== false}
                                        onChange={(e) => updateItemVisible(group.key, item.key, e.target.checked)}
                                        title="메뉴 표시 여부"
                                        className="h-4 w-4 shrink-0 rounded border-border" />
                                    <span className="w-20 shrink-0 text-[12px] text-muted">{item.key}</span>
                                    <div className="relative">
                                        <button type="button"
                                            onClick={() => setOpenIconPicker(openIconPicker === pickerId ? null : pickerId)}
                                            title="아이콘 변경"
                                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-background-secondary">
                                            {getIcon(item.iconKey, "dashboard")}
                                        </button>
                                        {openIconPicker === pickerId && (
                                            <IconPicker current={item.iconKey}
                                                onSelect={(k) => updateItemIcon(group.key, item.key, k)}
                                                onClose={() => setOpenIconPicker(null)} />
                                        )}
                                    </div>
                                    <input type="text" value={item.label}
                                        onChange={(e) => updateItemLabel(group.key, item.key, e.target.value)}
                                        className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-[14px] text-foreground outline-none focus:border-primary" />
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => moveItem(group.key, item.key, -1)} disabled={ii === 0}
                                            className="rounded border border-border px-2 py-1 text-[12px] text-muted hover:bg-background-secondary disabled:opacity-30">↑</button>
                                        <button onClick={() => moveItem(group.key, item.key, 1)} disabled={ii === sortedItems.length - 1}
                                            className="rounded border border-border px-2 py-1 text-[12px] text-muted hover:bg-background-secondary disabled:opacity-30">↓</button>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
