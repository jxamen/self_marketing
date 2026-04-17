"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { AliasLink as Link } from "@/lib/contexts/AliasMapContext";
import { apiFetch } from "@/lib/utils/api-client";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { OrderFormDefault } from "@/components/client-templates/order-form/OrderFormDefault";
import { OrderFormStacked } from "@/components/client-templates/order-form/OrderFormStacked";
import { OrderFormSummaryTop } from "@/components/client-templates/order-form/OrderFormSummaryTop";
import { OrderFormWizard } from "@/components/client-templates/order-form/OrderFormWizard";
import { OrderFormCardSections } from "@/components/client-templates/order-form/OrderFormCardSections";
import { OrderFormCompact } from "@/components/client-templates/order-form/OrderFormCompact";
import { SteppedOrderForm } from "@/components/client-templates/order-form/SteppedOrderForm";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";
import type { OrderFormField, OrderFormProduct } from "@/components/client-templates/order-form/order-form-shared";
import { computeEarliestStartDate } from "@/lib/utils/order-schedule";
import { evaluateCondition } from "@/lib/utils/field-condition";
import { AddressSearchInline } from "@/components/common/AddressSearchInline";
import { ImageUploadField } from "@/components/common/ImageUploadField";
import { MISSION_OPTIONS, parseMissionOptions } from "@/lib/catalogs/mission-options";
import { TagsInput } from "@/components/common/TagsInput";

type Field = OrderFormField;
type ProductDetail = OrderFormProduct;
type Balance = { available: number };

function parseSelectOptions(raw: string | null): { value: string; label: string }[] {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) return [];
    try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
            return parsed.map((o) => typeof o === "string"
                ? { value: o, label: o }
                : { value: String(o.value), label: String(o.label ?? o.value) });
        }
    } catch { /* fall through */ }
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean).map((s) => ({ value: s, label: s }));
}

export default function ClientProductDetailPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [balance, setBalance] = useState<number>(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
    const templates = useClientTemplates();

    useEffect(() => {
        Promise.all([
            apiFetch(`/api/v1/client/products/${id}`).then((r) => r.json() as Promise<{ data?: ProductDetail }>),
            apiFetch("/api/v1/client/balance").then((r) => r.json() as Promise<{ data?: Balance }>),
        ]).then(([pJson, bJson]) => {
            if (pJson.data) {
                setProduct(pJson.data);
                const defaults: Record<string, string> = {};
                for (const f of pJson.data.fields) {
                    if (f.defaultValue) defaults[f.fieldKey] = f.defaultValue;
                }
                setFieldValues(defaults);
            }
            if (bJson.data) setBalance(bJson.data.available);
        }).catch(() => {}).finally(() => setLoading(false));
    }, [id]);

    // 상품별 스케줄 규칙에 따른 최소 시작일 (YYYY-MM-DD)
    const earliestStart = useMemo(() => {
        if (!product) return "";
        return computeEarliestStartDate({
            dailyCutoffHour: product.dailyCutoffHour ?? null,
            processWeekends: product.processWeekends ?? 1,
            processHolidays: product.processHolidays ?? 1,
            processingLagDays: product.processingLagDays ?? 0,
        });
    }, [product]);

    // 주문 조건 + 스케줄 안내 항목들
    const noticeItems = useMemo(() => {
        if (!product) return [] as string[];
        const items: string[] = [];
        if (product.quantityMode === "total") {
            items.push(`모집 인원 ${product.minQuantity.toLocaleString()} ~ ${product.maxQuantity.toLocaleString()}명`);
        } else {
            items.push(`주문 수량 ${product.minQuantity.toLocaleString()} ~ ${product.maxQuantity.toLocaleString()}건`);
            if ((product.minDailyQuantity ?? 0) > 0) {
                items.push(`일 최소 ${product.minDailyQuantity.toLocaleString()}건 (이 미만으로는 주문 불가)`);
            }
            if (product.minDays > 1) items.push(`최소 진행기간 ${product.minDays}일`);
        }

        const hasCutoff = product.dailyCutoffHour !== null && product.dailyCutoffHour !== undefined;
        const noWeekend = product.processWeekends === 0;
        const lag = product.processingLagDays ?? 0;

        if (hasCutoff) items.push(`일일 ${product.dailyCutoffHour}시 접수 마감`);
        if (noWeekend) items.push("주말 제외");
        if (lag > 0) items.push(`접수 후 ${lag}영업일 뒤 진행 시작`);

        if (hasCutoff || noWeekend || lag > 0) {
            const now = new Date();
            const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
            if (earliestStart && earliestStart !== todayStr) {
                const d = new Date(earliestStart + "T00:00:00");
                const label = `${d.getMonth() + 1}월 ${d.getDate()}일 (${["일", "월", "화", "수", "목", "금", "토"][d.getDay()]})`;
                items.push(`지금 주문 시 실제 진행 시작: ${label}`);
            }
        }
        return items;
    }, [product, earliestStart]);

    // 시작일이 earliestStart 이전이면 자동 보정
    useEffect(() => {
        if (!earliestStart) return;
        const start = fieldValues["start_date"];
        if (start && start < earliestStart) {
            setFieldValues((prev) => ({ ...prev, start_date: earliestStart }));
        }
    }, [earliestStart, fieldValues]);

    // 기간 계산
    const durationDays = useMemo(() => {
        const start = fieldValues["start_date"];
        const end = fieldValues["end_date"];
        if (!start || !end) return 0;
        const diff = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
        return diff > 0 ? diff : 0;
    }, [fieldValues]);

    // 일수량 (daily 모드 전용)
    const isTotalMode = product?.quantityMode === "total";
    const dailyQty = isTotalMode ? 0 : (Number(fieldValues["daily_qty"]) || 0);

    // 총수량 산출
    //   - daily 모드: 일수량 × 기간 (자동) 또는 __manual_qty (직접)
    //   - total 모드: __manual_qty (총 모집 수 직접 입력)
    const hasAutoQty = !isTotalMode && dailyQty > 0 && durationDays > 0;
    const quantity = hasAutoQty
        ? dailyQty * durationDays
        : Number(fieldValues["__manual_qty"] ?? product?.minQuantity ?? 0);

    // 일 최소 주문 수량 검증 (daily 모드 + minDailyQuantity > 0)
    const dailyMin = product?.minDailyQuantity ?? 0;
    const dailyQtyOk = isTotalMode || dailyMin === 0 || dailyQty === 0 || dailyQty >= dailyMin;

    const totalPrice = (product?.salePrice ?? 0) * quantity;
    const remainingBalance = balance - totalPrice;
    const canOrder = !!product
        && quantity >= product.minQuantity
        && quantity <= product.maxQuantity
        && remainingBalance >= 0
        && quantity > 0
        && dailyQtyOk;

    const handleSubmit = async () => {
        if (!product) return;
        setErrorMsg("");
        setSubmitting(true);

        try {
            const fv = { ...fieldValues };
            delete fv["__manual_qty"];

            const res = await apiFetch("/api/v1/client/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    productId: product.id,
                    quantity,
                    fieldValues: Object.keys(fv).length > 0 ? fv : undefined,
                }),
            });

            const json = await res.json() as { data?: { id: number }; error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "주문에 실패했습니다"); return; }
            router.push(`/orders/${json.data?.id}`);
        } catch {
            setErrorMsg("네트워크 오류가 발생했습니다");
        } finally {
            setSubmitting(false);
        }
    };

    const renderField = (f: Field) => {
        const value = fieldValues[f.fieldKey] ?? "";
        const onChange = (v: string) => setFieldValues((prev) => ({ ...prev, [f.fieldKey]: v }));
        const baseClass = "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary";

        switch (f.fieldType) {
            case "TEXTAREA":
                return <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} placeholder={f.placeholder ?? ""} className={`${baseClass} resize-none`} />;
            case "NUMBER":
                return <input type="number" value={value} min={0}
                    onChange={(e) => {
                        const v = e.target.value;
                        // 마이너스 차단 (직접 입력/붙여넣기 모두)
                        onChange(v === "" ? "" : String(Math.max(0, Number(v))));
                    }}
                    onKeyDown={(e) => { if (e.key === "-" || e.key === "e" || e.key === "E") e.preventDefault(); }}
                    placeholder={f.placeholder ?? ""} className={`${baseClass} tabular-nums`} />;
            case "DATE": {
                // start_date/end_date는 상품 스케줄 규칙 + minDays 검증
                const isStart = f.fieldKey === "start_date";
                const isEnd = f.fieldKey === "end_date";
                const startVal = fieldValues["start_date"] ?? "";
                const minDate =
                    isStart ? earliestStart :
                    isEnd ? (startVal || earliestStart) :
                    undefined;

                const handleDateChange = (v: string) => {
                    // end_date 선택 시 최소 진행기간 검증
                    if (isEnd && v && startVal && product && product.minDays > 1) {
                        const diff = Math.ceil((new Date(v).getTime() - new Date(startVal).getTime()) / 86400000) + 1;
                        if (diff < product.minDays) {
                            alert(`최소 진행기간은 ${product.minDays}일입니다. 종료일을 다시 선택해주세요.`);
                            onChange("");
                            return;
                        }
                    }
                    // start_date 변경 시 end_date가 minDays 이하로 남으면 초기화
                    if (isStart && v && product && product.minDays > 1) {
                        const endVal = fieldValues["end_date"];
                        if (endVal) {
                            const diff = Math.ceil((new Date(endVal).getTime() - new Date(v).getTime()) / 86400000) + 1;
                            if (diff < product.minDays) {
                                setFieldValues((prev) => ({ ...prev, [f.fieldKey]: v, end_date: "" }));
                                return;
                            }
                        }
                    }
                    onChange(v);
                };

                // 입력칸 어디를 눌러도 캘린더가 뜨도록 showPicker() 호출
                const openPicker = (e: React.MouseEvent<HTMLInputElement> | React.FocusEvent<HTMLInputElement>) => {
                    const el = e.currentTarget as HTMLInputElement & { showPicker?: () => void };
                    if (typeof el.showPicker === "function") {
                        try { el.showPicker(); } catch { /* unsupported */ }
                    }
                };

                return (
                    <input type="date" value={value} onChange={(e) => handleDateChange(e.target.value)}
                        onClick={openPicker} onFocus={openPicker}
                        min={minDate || undefined}
                        className={`${baseClass} tabular-nums cursor-pointer`} />
                );
            }
            case "URL":
                return <input type="url" value={value} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder ?? "https://..."} className={baseClass} />;
            case "SELECT": {
                const options = parseSelectOptions(f.optionsJson);
                return (
                    <select value={value} onChange={(e) => onChange(e.target.value)} className={baseClass}>
                        <option value="">선택하세요</option>
                        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                );
            }
            case "MULTI_SELECT": {
                const options = parseSelectOptions(f.optionsJson);
                let selected: string[] = [];
                try {
                    const parsed = JSON.parse(value);
                    if (Array.isArray(parsed)) selected = parsed.filter((v): v is string => typeof v === "string");
                } catch { if (value) selected = value.split(",").map((s) => s.trim()).filter(Boolean); }
                const toggle = (v: string) => {
                    const next = selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v];
                    onChange(next.length ? JSON.stringify(next) : "");
                };
                return (
                    <div className="flex flex-wrap gap-2">
                        {options.length === 0 && <p className="text-[12px] text-muted">옵션 없음</p>}
                        {options.map((opt) => {
                            const active = selected.includes(opt.value);
                            return (
                                <button key={opt.value} type="button" onClick={() => toggle(opt.value)}
                                    className={`rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                                        active
                                            ? "border-primary bg-primary text-primary-foreground"
                                            : "border-border bg-background text-foreground hover:border-primary hover:text-primary"
                                    }`}>
                                    {active && <span className="mr-1">✓</span>}{opt.label}
                                </button>
                            );
                        })}
                    </div>
                );
            }
            case "ADDRESS":
                return <AddressSearchInline value={value} onChange={onChange} />;
            case "TAGS":
                return <TagsInput value={value} onChange={onChange} placeholder={f.placeholder ?? "입력 후 Enter 또는 쉼표로 추가"} />;
            case "MISSION_OPTIONS": {
                const selected = parseMissionOptions(value);
                const toggle = (code: string) => {
                    const set = new Set<string>(selected);
                    if (set.has(code)) set.delete(code); else set.add(code);
                    onChange(set.size === 0 ? "" : JSON.stringify(Array.from(set)));
                };
                return (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {MISSION_OPTIONS.map((opt) => {
                            const active = selected.includes(opt.code);
                            return (
                                <label key={opt.code}
                                    className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 transition-colors ${
                                        active
                                            ? "border-primary bg-primary/5"
                                            : "border-border bg-background hover:bg-background-secondary"
                                    }`}>
                                    <input type="checkbox" checked={active} onChange={() => toggle(opt.code)}
                                        className="mt-0.5 h-4 w-4 accent-primary" />
                                    <div className="min-w-0">
                                        <p className="text-[14px] font-medium text-foreground">
                                            <span className="mr-1.5">{opt.icon}</span>{opt.label}
                                        </p>
                                        <p className="mt-0.5 text-[12px] text-muted">{opt.desc}</p>
                                    </div>
                                </label>
                            );
                        })}
                    </div>
                );
            }
            case "IMAGE": {
                // validationJson.maxFiles 로 최대 개수 설정 가능 (기본 10장)
                let maxCount = 10;
                try {
                    const v = JSON.parse(f.validationJson ?? "{}") as { maxFiles?: number };
                    if (typeof v.maxFiles === "number" && v.maxFiles > 0) maxCount = v.maxFiles;
                } catch { /* skip */ }
                return <ImageUploadField value={value} onChange={onChange} maxCount={maxCount} />;
            }
            default:
                return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder ?? ""} className={baseClass} />;
        }
    };

    // 조건부 필터 — 현재 값에 따라 가시 필드만 반환
    const visibleFields = useMemo(() => {
        if (!product) return [] as Field[];
        return product.fields.filter((f) => evaluateCondition(f.conditionJson ?? null, fieldValues));
    }, [product, fieldValues]);

    if (loading) return <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>;
    if (!product) return <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center bg-background"><p className="text-[14px] text-muted">상품을 찾을 수 없습니다</p><Link href="/products" className="mt-3 text-[14px] text-primary hover:underline">목록으로</Link></div>;

    // 조건부 노출: 숨겨진 필드는 템플릿에 전달하지 않음
    const productForView = { ...product, fields: visibleFields };
    const viewProps = {
        product: productForView, balance, fieldValues, setFieldValues,
        durationDays, dailyQty, hasAutoQty, quantity,
        totalPrice, remainingBalance, canOrder,
        submitting, errorMsg,
        onSubmit: handleSubmit,
        renderField,
        noticeItems,
    };
    // 상품 설정에서 step 모드면 variant 무시하고 통합 스텝 폼 사용
    const Variant =
        product.fieldRenderMode === "step" ? SteppedOrderForm :
        templates["order-form"] === "stacked" ? OrderFormStacked :
        templates["order-form"] === "summary-top" ? OrderFormSummaryTop :
        templates["order-form"] === "wizard" ? OrderFormWizard :
        templates["order-form"] === "card-sections" ? OrderFormCardSections :
        templates["order-form"] === "compact-form" ? OrderFormCompact :
        OrderFormDefault;

    return (
        <TemplateColorScope slot="order-form">
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <div className="flex items-center gap-2 text-[14px] text-muted">
                    <Link href="/products" className="hover:text-foreground">상품</Link>
                    <span>/</span>
                    <span className="text-foreground">{product.title}</span>
                </div>
            </div>

            <Variant {...viewProps} />
        </div>
        </TemplateColorScope>
    );
}
