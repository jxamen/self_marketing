"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { MENU_KEYS, MENU_LABELS, MENU_GROUPS, getAccessibleMenus, type MenuKey, type PermissionsOverride } from "@/lib/utils/permissions";

type Staff = {
    id: number;
    name: string;
    role: string;
    permissionsJson: string | null;
};

type Props = {
    staffId: number | null;
    onClose: () => void;
    onUpdated: () => void;
};

export function StaffPermissionsModal({ staffId, onClose, onUpdated }: Props) {
    const [staff, setStaff] = useState<Staff | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [checkedMenus, setCheckedMenus] = useState<Set<MenuKey>>(new Set());
    const [successMsg, setSuccessMsg] = useState("");

    useEffect(() => {
        if (!staffId) return;
        setLoading(true);
        setSuccessMsg("");
        (async () => {
            try {
                const res = await apiFetch(`/api/v1/hq/staff/${staffId}`);
                const json = await res.json() as { data?: Staff };
                if (json.data) {
                    setStaff(json.data);
                    const accessible = getAccessibleMenus(json.data.role, json.data.permissionsJson);
                    setCheckedMenus(accessible);
                }
            } catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, [staffId]);

    if (!staffId) return null;

    const handleToggle = (key: MenuKey) => {
        if (key === "dashboard") return; // 항상 허용
        setCheckedMenus((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const handleSave = async () => {
        if (!staff) return;
        setSaving(true);

        // role 기본 권한 대비 차이 계산
        const defaults = getAccessibleMenus(staff.role);
        const allowed: MenuKey[] = [];
        const denied: MenuKey[] = [];

        for (const key of MENU_KEYS) {
            const isDefault = defaults.has(key);
            const isChecked = checkedMenus.has(key);
            if (isChecked && !isDefault) allowed.push(key);
            if (!isChecked && isDefault && key !== "dashboard") denied.push(key);
        }

        const override: PermissionsOverride = {};
        if (allowed.length > 0) override.allowed = allowed;
        if (denied.length > 0) override.denied = denied;

        const permissionsJson = Object.keys(override).length > 0 ? JSON.stringify(override) : null;

        try {
            await apiFetch(`/api/v1/hq/staff/${staffId}`, {
                method: "PATCH",
                body: JSON.stringify({ permissionsJson }),
            });
            setSuccessMsg("권한이 저장되었습니다");
            onUpdated();
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch { /* ignore */ }
        finally { setSaving(false); }
    };

    const roleDefaults = staff ? getAccessibleMenus(staff.role) : new Set<MenuKey>();

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/40" onClick={onClose} />
            <div className="relative z-10 w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-background shadow-xl">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-lg font-medium text-heading">메뉴 권한 설정</h2>
                        <p className="mt-0.5 text-[14px] text-muted">{staff?.name ?? ""} — {staff?.role ?? ""}</p>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto px-6 py-4">
                    {loading ? (
                        <p className="py-8 text-center text-[14px] text-muted">로딩 중...</p>
                    ) : (
                        <>
                            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

                            {MENU_GROUPS.map((group, gi) => (
                                <div key={gi} className={gi > 0 ? "mt-4" : ""}>
                                    {group.title && (
                                        <p className="mb-2 text-[13px] font-medium text-foreground-secondary">{group.title}</p>
                                    )}
                                    <div className="space-y-1">
                                        {group.keys.map((key) => {
                                            const isDefault = roleDefaults.has(key);
                                            const isChecked = checkedMenus.has(key);
                                            const isDashboard = key === "dashboard";
                                            return (
                                                <label key={key} className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-background-secondary ${isDashboard ? "opacity-50" : "cursor-pointer"}`}>
                                                    <input type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => handleToggle(key)}
                                                        disabled={isDashboard}
                                                        className="h-4 w-4 rounded border-border accent-primary" />
                                                    <span className="text-[14px] text-foreground">{MENU_LABELS[key]}</span>
                                                    {isDefault && !isDashboard && (
                                                        <span className="text-[12px] text-muted">(기본)</span>
                                                    )}
                                                    {isChecked && !isDefault && !isDashboard && (
                                                        <span className="text-[12px] text-primary">(추가)</span>
                                                    )}
                                                    {!isChecked && isDefault && !isDashboard && (
                                                        <span className="text-[12px] text-error">(제외)</span>
                                                    )}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
                    <button onClick={onClose}
                        className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        닫기
                    </button>
                    <button onClick={handleSave} disabled={saving}
                        className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "저장"}
                    </button>
                </div>
            </div>
        </div>
    );
}
