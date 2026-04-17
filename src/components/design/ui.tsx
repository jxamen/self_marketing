/** 디자인 패널 공용 UI — TemplatePicker, DashboardBlocksEditor, DesignPanel 에서 공유 */

export function PlacementCard({
    active, onClick, label, description, thumbnail,
}: {
    active: boolean;
    onClick: () => void;
    label: string;
    description: string;
    thumbnail: React.ReactNode;
}) {
    return (
        <button onClick={onClick}
            className={`relative rounded-xl border-2 p-4 text-left transition-all ${
                active ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border bg-background hover:border-primary/40 hover:shadow-sm"
            }`}
        >
            {active && (
                <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">✓</span>
            )}
            {thumbnail}
            <p className="mt-3 text-[14px] font-semibold text-heading">{label}</p>
            <p className="mt-0.5 text-[12px] text-foreground-secondary">{description}</p>
        </button>
    );
}

export function SegmentButton({
    active, onClick, label,
}: {
    active: boolean; onClick: () => void; label: string;
}) {
    return (
        <button onClick={onClick}
            className={`flex-1 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
                active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-foreground-secondary hover:bg-background-secondary"
            }`}
        >
            {label}
        </button>
    );
}

export function SizeSlider({
    label, value, min, max, step, unit, hint, onChange,
}: {
    label: string; value: number; min: number; max: number; step: number; unit: string; hint?: string;
    onChange: (n: number) => void;
}) {
    return (
        <div>
            <div className="mb-2 flex items-baseline justify-between">
                <label className="text-[14px] font-medium text-foreground">{label}</label>
                <span className="tabular-nums text-[13px] font-semibold text-primary">{value}{unit}</span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="w-full accent-primary"
            />
            <div className="flex items-center justify-between">
                <p className="text-[11px] text-muted">{min}{unit} ~ {max}{unit}</p>
                <input
                    type="number"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)));
                    }}
                    className="w-20 rounded-md border border-border bg-background px-2 py-1 text-right text-[12px] tabular-nums text-foreground outline-none focus:border-primary"
                />
            </div>
            {hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
        </div>
    );
}

export function CardSaveButton({ onSave, saving }: { onSave: () => void; saving: boolean }) {
    return (
        <button onClick={onSave} disabled={saving}
            className="inline-flex flex-shrink-0 items-center gap-1 rounded-md bg-primary px-3 py-1 text-[12px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
            {saving ? "저장 중..." : "저장"}
        </button>
    );
}

export function TextField({
    label, value, onChange, placeholder,
}: {
    label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">{label}</label>
            <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
        </div>
    );
}

export function WidgetControl({
    label, value, onChange,
}: {
    label: string;
    value: { show: boolean; position: "header" | "lnb" | "footer" };
    onChange: (v: { show: boolean; position: "header" | "lnb" | "footer" }) => void;
}) {
    return (
        <div className="rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
                <p className="text-[14px] font-semibold text-heading">{label}</p>
                <label className="inline-flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={value.show}
                        onChange={(e) => onChange({ ...value, show: e.target.checked })}
                        className="h-4 w-4 accent-primary" />
                    <span className={`text-[12px] ${value.show ? "font-semibold text-primary" : "text-muted"}`}>
                        {value.show ? "노출" : "숨김"}
                    </span>
                </label>
            </div>
            <div className="mt-3">
                <p className="mb-2 text-[12px] font-medium text-foreground-secondary">위치</p>
                <div className="flex gap-2">
                    {(["header", "lnb", "footer"] as const).map((pos) => (
                        <button key={pos}
                            disabled={!value.show}
                            onClick={() => onChange({ ...value, position: pos })}
                            className={`flex-1 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition-colors ${
                                value.position === pos
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border bg-background text-foreground-secondary hover:bg-background-secondary"
                            } disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                            {pos === "header" ? "헤더 우측" : pos === "lnb" ? "LNB 하단" : "푸터"}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
