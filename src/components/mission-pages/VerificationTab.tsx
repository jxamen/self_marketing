"use client";

/**
 * 검증 설정 탭 — 규칙 레지스트리 기반.
 * 신규 규칙 추가 시:
 *  1) server: src/lib/services/mission-pages/verification-rules/<code>.ts 모듈 작성
 *  2) client: 이 파일의 EDITORS 맵에 <code> → React 컴포넌트 등록
 */

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

export type VerificationState = {
    code: string;
    config: Record<string, unknown>;
} | null;

type CatalogField = {
    key: string;
    label: string;
    kind: "scalar" | "list";
    description?: string;
};

type Props = {
    value: VerificationState;
    onChange: (next: VerificationState) => void;
};

// ─── 규칙 카탈로그 (server 의 verification-rules/index.ts 와 sync) ───
const RULE_CATALOG = [
    {
        code: "field_exact",
        label: "필드 완전 일치",
        description: "주문에 수집된 단일 필드(전화번호·주소 등)와 참여자 입력이 정확히 일치",
        default: () => ({ fieldKey: "", caseInsensitive: false, trim: true }),
    },
    {
        code: "field_list_contains",
        label: "리스트 항목 매칭",
        description: "주문에 수집된 리스트 필드(주차장·명소 카테고리들) 중 어느 항목에라도 입력 매칭. 여러 카테고리 선택 가능",
        default: () => ({ fieldKeys: [], caseInsensitive: true, trim: true, matchMode: "substring" }),
    },
    {
        code: "url_contains_all",
        label: "URL 다중 토큰 포함",
        description: "참여자 URL 에 지정 토큰(고정 문자 + 주문 필드값) 모두 포함",
        default: () => ({ tokens: [{ kind: "literal", value: "" }], caseInsensitive: true }),
    },
    {
        code: "image_upload",
        label: "이미지 업로드 검증",
        description: "캡쳐 이미지를 외부 검증 서버로 전송해 즉시 판정. 서버 URL 미설정 시 수동 검수 대기",
        default: () => ({ verifyEndpoint: null, hmacSecret: null, timeoutSec: 15, extraFields: [] }),
    },
] as const;

type RuleCode = (typeof RULE_CATALOG)[number]["code"];

export function VerificationTab({ value, onChange }: Props) {
    const currentCode = value?.code ?? null;
    const currentConfig = value?.config ?? {};
    const [catalog, setCatalog] = useState<CatalogField[]>([]);

    useEffect(() => {
        (async () => {
            try {
                const res = await apiFetch("/api/v1/hq/mission-pages/field-catalog");
                const json = await res.json() as { data?: { fields: CatalogField[] } };
                setCatalog(json.data?.fields ?? []);
            } catch { /* ignore — falls back to empty list */ }
        })();
    }, []);

    const scalarFields = catalog.filter((f) => f.kind === "scalar");
    const listFields = catalog.filter((f) => f.kind === "list");

    const selectRule = (code: RuleCode | null) => {
        if (code === null) { onChange(null); return; }
        if (currentCode === code) return;
        const def = RULE_CATALOG.find((r) => r.code === code)!;
        onChange({ code, config: def.default() });
    };

    const updateConfig = (patch: Record<string, unknown>) => {
        if (!value) return;
        onChange({ code: value.code, config: { ...value.config, ...patch } });
    };

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5">
                <h2 className="mb-3 text-[14px] font-semibold text-heading">검증 규칙</h2>
                <p className="mb-4 text-[12px] text-muted">
                    참여자가 제출한 내용을 어떻게 검증할지 선택합니다. <strong>정답 데이터는 주문 시점에
                    자동 수집된 값 (주변 명소·주차장·전화번호 등)</strong> 에서 가져옵니다.
                    여기서는 &ldquo;어떤 규칙으로 비교할지&rdquo; 만 설정합니다.
                </p>
                <div className="space-y-2">
                    <label className="flex items-center gap-2">
                        <input type="radio" checked={currentCode === null} onChange={() => selectRule(null)} className="accent-primary" />
                        <span className="text-[14px] text-foreground">검증 없음 (제출 즉시 확정)</span>
                    </label>
                    {RULE_CATALOG.map((opt) => (
                        <label key={opt.code} className="flex cursor-pointer items-start gap-2 rounded-lg border border-border p-3 hover:border-primary/40">
                            <input
                                type="radio"
                                checked={currentCode === opt.code}
                                onChange={() => selectRule(opt.code)}
                                className="mt-0.5 accent-primary"
                            />
                            <div className="flex-1">
                                <div className="text-[14px] font-medium text-heading">{opt.label} <code className="ml-1 rounded bg-background-secondary px-1 py-0.5 text-[11px] font-mono text-muted">{opt.code}</code></div>
                                <div className="text-[12px] text-muted">{opt.description}</div>
                            </div>
                        </label>
                    ))}
                </div>
            </div>

            {currentCode === "field_exact" && <FieldExactEditor config={currentConfig} onChange={updateConfig} fields={scalarFields} />}
            {currentCode === "field_list_contains" && <FieldListContainsEditor config={currentConfig} onChange={updateConfig} fields={listFields} />}
            {currentCode === "url_contains_all" && <UrlContainsAllEditor config={currentConfig} onChange={updateConfig} fields={scalarFields} />}
            {currentCode === "image_upload" && <ImageUploadEditor config={currentConfig} onChange={updateConfig} />}
        </div>
    );
}

// ─── 공용 필드 선택 UI ───

function FieldSelector({
    value, onChange, fields, placeholder,
}: {
    value: string; onChange: (v: string) => void; fields: CatalogField[]; placeholder?: string;
}) {
    const selected = fields.find((f) => f.key === value);
    return (
        <>
            <select value={value} onChange={(e) => onChange(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary">
                <option value="">{placeholder ?? "-- 필드를 선택하세요 --"}</option>
                {fields.map((f) => (
                    <option key={f.key} value={f.key}>
                        {f.label} ({f.key})
                    </option>
                ))}
            </select>
            {selected?.description && (
                <p className="mt-1 text-[11.5px] text-muted">{selected.description}</p>
            )}
        </>
    );
}

// ─── 규칙별 편집기 ───

function FieldExactEditor({ config, onChange, fields }: {
    config: Record<string, unknown>; onChange: (patch: Record<string, unknown>) => void; fields: CatalogField[];
}) {
    const fieldKey = String(config.fieldKey ?? "");
    const caseInsensitive = !!config.caseInsensitive;
    const trim = config.trim !== false;
    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <h3 className="mb-3 text-[14px] font-semibold text-heading">정답 소스 필드</h3>
            <p className="mb-3 text-[12px] text-muted">주문 시점에 자동 수집된 단일 값 필드 중 하나 선택.</p>
            <FieldSelector value={fieldKey} onChange={(v) => onChange({ fieldKey: v })} fields={fields} />
            <div className="mt-4 flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-[13px] text-foreground">
                    <input type="checkbox" checked={caseInsensitive} onChange={(e) => onChange({ caseInsensitive: e.target.checked })} className="accent-primary" />
                    대소문자 무시
                </label>
                <label className="flex items-center gap-2 text-[13px] text-foreground">
                    <input type="checkbox" checked={trim} onChange={(e) => onChange({ trim: e.target.checked })} className="accent-primary" />
                    앞뒤 공백 제거
                </label>
            </div>
        </div>
    );
}

function FieldListContainsEditor({ config, onChange, fields }: {
    config: Record<string, unknown>; onChange: (patch: Record<string, unknown>) => void; fields: CatalogField[];
}) {
    const fieldKeys = Array.isArray(config.fieldKeys) ? (config.fieldKeys as string[]) : [];
    const matchMode = config.matchMode === "exact" ? "exact" : "substring";
    const caseInsensitive = config.caseInsensitive !== false;
    const trim = config.trim !== false;

    const toggle = (key: string) => {
        const next = fieldKeys.includes(key) ? fieldKeys.filter((k) => k !== key) : [...fieldKeys, key];
        onChange({ fieldKeys: next });
    };

    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <h3 className="mb-3 text-[14px] font-semibold text-heading">리스트 필드 선택 (복수 가능)</h3>
            <p className="mb-3 text-[12px] text-muted">
                매칭할 리스트 필드를 <strong>1개 이상</strong> 선택. 여러 카테고리 선택 시 union 으로 검사 —
                참여자 입력이 선택된 리스트 중 어느 항목에라도 매칭되면 통과.<br />
                예: 주차장 미션은 <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">parking_lots</code> 1개 선택.
                주변 명소 미션(4카테고리 랜덤 로테이션)은 <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">nearby_*</code> 4개 모두 선택.
            </p>
            <div className="space-y-1.5">
                {fields.length === 0 && <p className="text-[12px] text-muted">사용 가능한 리스트 필드가 없습니다</p>}
                {fields.map((f) => {
                    const checked = fieldKeys.includes(f.key);
                    return (
                        <label key={f.key} className="flex cursor-pointer items-start gap-2 rounded-md border border-border px-3 py-2 hover:border-primary/40">
                            <input type="checkbox" checked={checked} onChange={() => toggle(f.key)} className="mt-0.5 accent-primary" />
                            <div className="flex-1">
                                <div className="text-[13px] text-foreground">{f.label} <code className="ml-1 rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px] text-muted">{f.key}</code></div>
                                {f.description && <div className="text-[11px] text-muted">{f.description}</div>}
                            </div>
                        </label>
                    );
                })}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">매칭 방식</label>
                    <select value={matchMode} onChange={(e) => onChange({ matchMode: e.target.value })}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary">
                        <option value="substring">substring (포함)</option>
                        <option value="exact">exact (완전 일치)</option>
                    </select>
                </div>
                <div className="flex items-end gap-3 text-[13px] text-foreground">
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={caseInsensitive} onChange={(e) => onChange({ caseInsensitive: e.target.checked })} className="accent-primary" />
                        대소문자 무시
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={trim} onChange={(e) => onChange({ trim: e.target.checked })} className="accent-primary" />
                        공백 제거
                    </label>
                </div>
            </div>
        </div>
    );
}

type Token = { kind: "literal"; value: string } | { kind: "field"; key: string };

function UrlContainsAllEditor({ config, onChange, fields }: {
    config: Record<string, unknown>; onChange: (patch: Record<string, unknown>) => void; fields: CatalogField[];
}) {
    const tokens = (Array.isArray(config.tokens) ? config.tokens : []) as Token[];
    const caseInsensitive = config.caseInsensitive !== false;

    const update = (next: Token[]) => onChange({ tokens: next });
    const addLiteral = () => update([...tokens, { kind: "literal", value: "" }]);
    const addField = () => update([...tokens, { kind: "field", key: "" }]);
    const remove = (i: number) => update(tokens.filter((_, j) => j !== i));
    const patch = (i: number, next: Token) => update(tokens.map((t, j) => j === i ? next : t));

    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <h3 className="mb-3 text-[14px] font-semibold text-heading">포함 토큰 (AND)</h3>
            <p className="mb-3 text-[12px] text-muted">
                참여자 URL 에 아래 토큰들이 <strong>모두 포함</strong> 되면 통과.<br />
                <strong>literal</strong>: 고정 문자열 (예: <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">location</code>, <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">filter=transportation</code>)<br />
                <strong>field</strong>: 주문 수집 필드값에서 드롭다운 선택
            </p>
            <div className="space-y-2">
                {tokens.length === 0 && <p className="text-[12px] text-muted">토큰이 없습니다. 아래 버튼으로 추가하세요.</p>}
                {tokens.map((t, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <select value={t.kind} onChange={(e) => {
                            const k = e.target.value === "field" ? "field" : "literal";
                            patch(i, k === "field" ? { kind: "field", key: "" } : { kind: "literal", value: "" });
                        }} className="w-28 rounded-lg border border-border bg-background px-2 py-2 text-[13px] outline-none focus:border-primary">
                            <option value="literal">literal</option>
                            <option value="field">field</option>
                        </select>
                        {t.kind === "literal" ? (
                            <input type="text" value={t.value} onChange={(e) => patch(i, { kind: "literal", value: e.target.value })}
                                placeholder="예: location"
                                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-mono outline-none focus:border-primary" />
                        ) : (
                            <select value={t.key} onChange={(e) => patch(i, { kind: "field", key: e.target.value })}
                                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-primary">
                                <option value="">-- 필드 선택 --</option>
                                {fields.map((f) => (
                                    <option key={f.key} value={f.key}>{f.label} ({f.key})</option>
                                ))}
                            </select>
                        )}
                        <button type="button" onClick={() => remove(i)} className="rounded-md border border-border px-2 py-2 text-[12px] text-error hover:bg-error/10">✕</button>
                    </div>
                ))}
            </div>
            <div className="mt-3 flex gap-2">
                <button type="button" onClick={addLiteral} className="rounded-md border border-dashed border-border px-3 py-1.5 text-[12px] text-muted hover:border-primary hover:text-primary">+ literal 추가</button>
                <button type="button" onClick={addField} className="rounded-md border border-dashed border-border px-3 py-1.5 text-[12px] text-muted hover:border-primary hover:text-primary">+ field 추가</button>
            </div>
            <label className="mt-4 flex items-center gap-2 text-[13px] text-foreground">
                <input type="checkbox" checked={caseInsensitive} onChange={(e) => onChange({ caseInsensitive: e.target.checked })} className="accent-primary" />
                대소문자 무시
            </label>
        </div>
    );
}

type ExtraField = { name: string; value: string };

function ImageUploadEditor({ config, onChange }: {
    config: Record<string, unknown>; onChange: (patch: Record<string, unknown>) => void;
}) {
    const endpoint = (typeof config.verifyEndpoint === "string" ? config.verifyEndpoint : "") || "";
    const secret = (typeof config.hmacSecret === "string" ? config.hmacSecret : "") || "";
    const timeout = typeof config.timeoutSec === "number" ? config.timeoutSec : 15;
    const extraFields = (Array.isArray(config.extraFields) ? config.extraFields : []) as ExtraField[];
    const [showSecret, setShowSecret] = useState(false);

    const updateExtra = (next: ExtraField[]) => onChange({ extraFields: next });
    const addRow = () => updateExtra([...extraFields, { name: "", value: "" }]);
    const removeRow = (i: number) => updateExtra(extraFields.filter((_, j) => j !== i));
    const patchRow = (i: number, patch: Partial<ExtraField>) =>
        updateExtra(extraFields.map((ef, j) => j === i ? { ...ef, ...patch } : ef));

    return (
        <div className="rounded-xl border border-border bg-background p-5">
            <h3 className="mb-3 text-[14px] font-semibold text-heading">외부 검증 서버 설정</h3>
            <p className="mb-3 text-[12px] text-muted">
                참여자가 업로드한 이미지를 서버로 POST (<code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">multipart/form-data</code>:
                <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">image</code> 파일 + 아래 추가 필드들).
                서버 응답 <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[11px]">{`{ ok: boolean, reason?: string }`}</code>.
                서버 URL 비워두면 수동 검수 대기(pending) 저장.
            </p>

            <div className="space-y-3">
                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">검증 서버 URL</label>
                    <input type="url" value={endpoint}
                        onChange={(e) => onChange({ verifyEndpoint: e.target.value || null })}
                        placeholder="https://image-verify.example.com/check"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary" />
                </div>

                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <label className="text-[12px] font-medium text-foreground-secondary">추가 form 필드 (name → value)</label>
                        <button type="button" onClick={addRow}
                            className="rounded-md border border-dashed border-border px-2.5 py-1 text-[11.5px] text-muted hover:border-primary hover:text-primary">
                            + 필드 추가
                        </button>
                    </div>
                    <p className="mb-2 text-[11px] text-muted">
                        서버가 이미지에서 무엇을 탐지할지 식별하는 필드들. 예: <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[10px]">target=place_heart</code>, <code className="rounded bg-background-secondary px-1 py-0.5 font-mono text-[10px]">target=green_star</code>.
                        서버는 이 name/value 쌍으로 처리 로직 분기.
                    </p>
                    {extraFields.length === 0 ? (
                        <p className="rounded-md border border-dashed border-border px-3 py-3 text-center text-[12px] text-muted">
                            추가된 필드 없음
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {extraFields.map((ef, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <input type="text" value={ef.name}
                                        onChange={(e) => patchRow(i, { name: e.target.value })}
                                        placeholder="필드명 (form key)"
                                        className="w-40 rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-mono outline-none focus:border-primary" />
                                    <input type="text" value={ef.value}
                                        onChange={(e) => patchRow(i, { value: e.target.value })}
                                        placeholder="값"
                                        className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-mono outline-none focus:border-primary" />
                                    <button type="button" onClick={() => removeRow(i)}
                                        className="rounded-md border border-border px-2 py-2 text-[12px] text-error hover:bg-error/10">✕</button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">HMAC Secret (옵션)</label>
                    <div className="flex gap-2">
                        <input type={showSecret ? "text" : "password"} value={secret}
                            onChange={(e) => onChange({ hmacSecret: e.target.value || null })}
                            placeholder="외부 서버와 약속된 secret"
                            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono outline-none focus:border-primary" />
                        <button type="button" onClick={() => setShowSecret((v) => !v)}
                            className="rounded-md border border-border px-3 py-2 text-[12px] hover:bg-background-secondary">
                            {showSecret ? "숨기기" : "표시"}
                        </button>
                    </div>
                    <p className="mt-1 text-[11px] text-muted">설정하면 요청에 X-HMAC-Signature 헤더 추가.</p>
                </div>

                <div>
                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">Timeout (초)</label>
                    <input type="number" min={1} max={60} value={timeout}
                        onChange={(e) => onChange({ timeoutSec: Number(e.target.value) || 15 })}
                        className="w-24 rounded-lg border border-border bg-background px-3 py-2 text-[14px] tabular-nums outline-none focus:border-primary" />
                </div>
            </div>
        </div>
    );
}
