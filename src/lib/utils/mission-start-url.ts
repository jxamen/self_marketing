/**
 * 미션 시작 URL 유틸 — 엔트리 방식 가중치 랜덤 선택 + 템플릿 치환 + 스킴/Fallback 오픈.
 *
 * 템플릿 변수:
 *  - {keyword}        주문별 수집 키워드 pool 에서 랜덤 (지금은 placeholder)
 *  - {product_name}   플레이스/상품명
 *  - {oquery}         이전 검색어
 *  - {encoded_target} target_url_template 값을 encodeURIComponent 한 문자열 (scheme 안에 삽입)
 */

export type EntryMethod = {
    code: string;
    label: string;
    schemeTemplate: string | null;
    fallbackUrlTemplate: string;
    targetUrlTemplate: string | null;
    isActive: number;
    defaultWeight?: number;
};

export type StartMethodRatio = {
    methodCode: string;
    weight: number;
    /** 미션 페이지별 fallback URL 오버라이드. 없으면 카탈로그 기본값 사용 */
    fallbackUrl?: string | null;
};

export type PickedEntry = {
    method: EntryMethod;
    /** 선택된 ratio 의 fallbackUrl override (ratios 경로로 선택된 경우에만) */
    fallbackOverride: string | null;
};

export type StartContext = {
    keyword?: string;
    productName?: string;
    oquery?: string;
};

/**
 * 가중치 랜덤 선택.
 * 우선순위:
 *   1) ratios (미션 페이지 override) — 값 있으면 이것만 사용. fallbackUrl 오버라이드 포함
 *   2) 활성 방식들의 defaultWeight — 합계 > 0 이면 가중치 랜덤
 *   3) 활성 방식 중 첫 번째 (안전 fallback)
 */
export function pickEntryMethod(ratios: StartMethodRatio[], methods: EntryMethod[]): PickedEntry | null {
    const active = methods.filter((m) => m.isActive === 1);
    const activeMap = new Map(active.map((m) => [m.code, m]));

    // 1) ratios 기반
    const overrideValid = ratios.filter((r) => activeMap.has(r.methodCode) && r.weight > 0);
    if (overrideValid.length > 0) {
        const picked = weightedPick(overrideValid.map((r) => ({ item: r, weight: r.weight })));
        return {
            method: activeMap.get(picked.methodCode)!,
            fallbackOverride: picked.fallbackUrl ?? null,
        };
    }

    // 2) defaultWeight
    const defaultPool = active
        .map((m) => ({ item: m, weight: m.defaultWeight ?? 0 }))
        .filter((x) => x.weight > 0);
    if (defaultPool.length > 0) {
        return { method: weightedPick(defaultPool), fallbackOverride: null };
    }

    // 3) 첫 활성
    return active[0] ? { method: active[0], fallbackOverride: null } : null;
}

function weightedPick<T>(pool: { item: T; weight: number }[]): T {
    const total = pool.reduce((a, x) => a + x.weight, 0);
    let roll = Math.random() * total;
    for (const x of pool) {
        roll -= x.weight;
        if (roll <= 0) return x.item;
    }
    return pool[pool.length - 1].item;
}

function applyTemplate(tpl: string, ctx: StartContext & { encodedTarget?: string }): string {
    return tpl
        .replace(/\{keyword\}/g, encodeURIComponent(ctx.keyword ?? ""))
        .replace(/\{product_name\}/g, encodeURIComponent(ctx.productName ?? ""))
        .replace(/\{oquery\}/g, encodeURIComponent(ctx.oquery ?? ""))
        .replace(/\{encoded_target\}/g, ctx.encodedTarget ?? "");
}

/**
 * 선택된 방식으로 scheme + fallback URL 조립.
 * fallbackOverride 가 주어지면 카탈로그 기본 fallback 대신 사용.
 */
export function buildStartUrls(
    method: EntryMethod,
    ctx: StartContext,
    fallbackOverride?: string | null,
): { scheme: string | null; fallbackUrl: string } {
    const target = method.targetUrlTemplate ? applyTemplate(method.targetUrlTemplate, ctx) : "";
    const encodedTarget = target ? encodeURIComponent(target) : "";
    const scheme = method.schemeTemplate ? applyTemplate(method.schemeTemplate, { ...ctx, encodedTarget }) : null;
    const fallbackTpl = fallbackOverride && fallbackOverride.length > 0
        ? fallbackOverride
        : method.fallbackUrlTemplate;
    const fallbackUrl = applyTemplate(fallbackTpl, ctx);
    return { scheme, fallbackUrl };
}

/**
 * 클라이언트: 스킴 먼저 시도, 1.5초 내 앱 전환 없으면 fallback URL 로 이동.
 * 스킴이 없으면 즉시 fallback URL 오픈.
 *
 * newTab=true → fallback URL 은 새 탭으로 오픈 (preview 페이지 유지용).
 *   앱 스킴은 커스텀 스킴 특성상 새 탭 이동이 의미 없으므로 동일 창에서 시도하되,
 *   앱 전환 실패 시 열리는 fallback 만 새 탭으로 간다.
 */
export function openStartUrl(urls: { scheme: string | null; fallbackUrl: string }, options?: { newTab?: boolean }): void {
    if (typeof window === "undefined") return;
    const newTab = options?.newTab ?? false;

    const openFallback = () => {
        if (newTab) {
            window.open(urls.fallbackUrl, "_blank", "noopener,noreferrer");
        } else {
            window.location.href = urls.fallbackUrl;
        }
    };

    if (!urls.scheme) {
        openFallback();
        return;
    }

    let hasApp = false;
    const timer = window.setTimeout(() => {
        if (!hasApp) openFallback();
    }, 1500);

    const onBlur = () => {
        hasApp = true;
        window.clearTimeout(timer);
        window.removeEventListener("blur", onBlur);
    };
    window.addEventListener("blur", onBlur);

    // 앱 스킴은 iframe 방식이 차단 감지에 안정적. 실패해도 페이지 이탈 없음.
    // iOS Safari 최신은 location.href 도 허용하므로 양쪽 시도.
    try {
        const iframe = document.createElement("iframe");
        iframe.style.display = "none";
        iframe.src = urls.scheme;
        document.body.appendChild(iframe);
        setTimeout(() => { try { document.body.removeChild(iframe); } catch { /* ignore */ } }, 500);
    } catch { /* ignore */ }

    // 백업: anchor click (일부 안드로이드에서 iframe 차단 시 동작)
    const a = document.createElement("a");
    a.href = urls.scheme;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    try { document.body.removeChild(a); } catch { /* ignore */ }
}
