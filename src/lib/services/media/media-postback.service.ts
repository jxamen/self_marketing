import { eq, and, asc, sql } from "drizzle-orm";
import { mediaSources, mediaPayloadFields, mediaMissionFields } from "@/lib/db/schema/media";
import { products } from "@/lib/db/schema/products";
import type { Database } from "@/lib/db";
import type { PayloadFieldInput } from "./media.types";
import { MediaError, applyTransform } from "./media.service";

type ValueSource = NonNullable<typeof mediaPayloadFields.$inferInsert["valueSource"]>;

/**
 * 매체 포스트백/미션 필드 관리 + 포스트백 테스트 발송.
 * - 페이로드 필드 (포스트백 빌더용)
 * - 미션 리스트 응답 필드 (매체별 또는 전역)
 * - testPayloadDispatch: HMAC 서명 포함 실제/드라이런 송신
 */
export class MediaPostbackService {
    constructor(private db: Database) {}

    async listPayloadFields(mediaId: number, productId: number) {
        return this.db.select().from(mediaPayloadFields)
            .where(and(eq(mediaPayloadFields.mediaId, mediaId), eq(mediaPayloadFields.productId, productId)))
            .orderBy(asc(mediaPayloadFields.sortOrder), asc(mediaPayloadFields.id));
    }

    /**
     * (매체, 상품) 조합의 페이로드 필드 일괄 교체.
     * 기존 필드 모두 삭제 후 재삽입.
     */
    async replacePayloadFields(mediaId: number, productId: number, fields: PayloadFieldInput[]) {
        const media = await this.db.select({ id: mediaSources.id }).from(mediaSources).where(eq(mediaSources.id, mediaId)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        const product = await this.db.select({ id: products.id }).from(products).where(eq(products.id, productId)).get();
        if (!product) throw new MediaError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다");

        const keys = fields.map((f) => f.fieldKey);
        if (new Set(keys).size !== keys.length) {
            throw new MediaError("DUPLICATE_KEY", "필드 키가 중복되었습니다");
        }

        validateFieldSources(fields);

        await this.db.delete(mediaPayloadFields)
            .where(and(eq(mediaPayloadFields.mediaId, mediaId), eq(mediaPayloadFields.productId, productId)));

        if (fields.length === 0) return [];

        const CHUNK = 5;
        const results = [];
        for (let i = 0; i < fields.length; i += CHUNK) {
            const chunk = fields.slice(i, i + CHUNK).map((f) => ({
                mediaId,
                productId,
                fieldKey: f.fieldKey,
                label: f.label,
                fieldType: f.fieldType,
                isRequired: f.isRequired,
                valueSource: f.valueSource as ValueSource,
                staticValue: f.staticValue ?? null,
                computedKey: f.computedKey ?? null,
                productFieldKey: f.productFieldKey ?? null,
                transform: f.transform ?? null,
                sortOrder: f.sortOrder,
            }));
            const inserted = await this.db.insert(mediaPayloadFields).values(chunk).returning();
            results.push(...inserted);
        }
        return results;
    }

    /**
     * 미션 리스트 필드 조회. productId=null 이면 전역(기본) 필드.
     * 매체에 상품별 필드가 없으면 호출 시점에서 전역 필드를 fallback 으로 씀.
     */
    async listMissionFields(mediaId: number, productId: number | null) {
        if (productId == null) {
            return this.db.select().from(mediaMissionFields)
                .where(and(eq(mediaMissionFields.mediaId, mediaId), sql`${mediaMissionFields.productId} IS NULL`))
                .orderBy(asc(mediaMissionFields.sortOrder), asc(mediaMissionFields.id));
        }
        return this.db.select().from(mediaMissionFields)
            .where(and(eq(mediaMissionFields.mediaId, mediaId), eq(mediaMissionFields.productId, productId)))
            .orderBy(asc(mediaMissionFields.sortOrder), asc(mediaMissionFields.id));
    }

    /** (매체, 상품) 미션 필드 일괄 교체. productId=null = 전역 기본값. */
    async replaceMissionFields(mediaId: number, productId: number | null, fields: PayloadFieldInput[]) {
        const media = await this.db.select({ id: mediaSources.id }).from(mediaSources).where(eq(mediaSources.id, mediaId)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        if (productId != null) {
            const p = await this.db.select({ id: products.id }).from(products).where(eq(products.id, productId)).get();
            if (!p) throw new MediaError("PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다");
        }

        const keys = fields.map((f) => f.fieldKey);
        if (new Set(keys).size !== keys.length) {
            throw new MediaError("DUPLICATE_KEY", "필드 키가 중복되었습니다");
        }

        validateFieldSources(fields);

        if (productId == null) {
            await this.db.delete(mediaMissionFields)
                .where(and(eq(mediaMissionFields.mediaId, mediaId), sql`${mediaMissionFields.productId} IS NULL`));
        } else {
            await this.db.delete(mediaMissionFields)
                .where(and(eq(mediaMissionFields.mediaId, mediaId), eq(mediaMissionFields.productId, productId)));
        }

        if (fields.length === 0) return [];

        const CHUNK = 5;
        const results = [];
        for (let i = 0; i < fields.length; i += CHUNK) {
            const chunk = fields.slice(i, i + CHUNK).map((f) => ({
                mediaId,
                productId,
                fieldKey: f.fieldKey,
                label: f.label ?? null,
                fieldType: f.fieldType,
                isRequired: f.isRequired,
                valueSource: f.valueSource as ValueSource,
                staticValue: f.staticValue ?? null,
                computedKey: f.computedKey ?? null,
                productFieldKey: f.productFieldKey ?? null,
                transform: f.transform ?? null,
                sortOrder: f.sortOrder,
            }));
            const inserted = await this.db.insert(mediaMissionFields).values(chunk).returning();
            results.push(...inserted);
        }
        return results;
    }

    /**
     * 포스트백 페이로드 테스트 발송.
     * - fieldsOverride 가 주어지면 DB 대신 그 필드 정의로 빌드 (저장 전 테스트 가능)
     * - context 로 computed/product_field 값을 주입
     * - overrideUrl 가 주어지면 매체의 webhookUrl 대신 사용
     */
    async testPayloadDispatch(params: {
        mediaId: number;
        productId: number;
        method?: "GET" | "POST";
        overrideUrl?: string | null;
        context?: Record<string, string>;
        fieldsOverride?: PayloadFieldInput[];
        dryRun?: boolean;
    }) {
        const { mediaId, productId, method = "POST", overrideUrl, context = {}, fieldsOverride, dryRun = false } = params;

        const media = await this.db.select().from(mediaSources).where(eq(mediaSources.id, mediaId)).get();
        if (!media) throw new MediaError("NOT_FOUND", "매체를 찾을 수 없습니다");

        const fields = fieldsOverride
            ? [...fieldsOverride].sort((a, b) => a.sortOrder - b.sortOrder)
            : await this.listPayloadFields(mediaId, productId);

        const payload = buildPayload(fields, context);

        const url = overrideUrl ?? media.webhookUrl ?? null;
        if (!url) throw new MediaError("NO_WEBHOOK_URL", "매체 webhookUrl 이 설정되지 않았고, 테스트 URL도 입력되지 않았습니다");

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (media.hmacSecret) {
            headers["X-HMAC-Signature"] = await hmacSign(media.hmacSecret, JSON.stringify(payload));
        }

        let finalUrl = url;
        let bodyStr: string | null = null;
        if (method === "GET") {
            const qs = new URLSearchParams();
            for (const [k, v] of Object.entries(payload)) qs.append(k, String(v ?? ""));
            finalUrl = url + (url.includes("?") ? "&" : "?") + qs.toString();
        } else {
            bodyStr = JSON.stringify(payload);
        }

        const request = { url: finalUrl, method, headers, payload, body: bodyStr };

        if (dryRun) {
            return { request, response: null, error: null, latencyMs: 0 };
        }

        const started = Date.now();
        try {
            const res = await fetch(finalUrl, { method, headers, body: bodyStr ?? undefined });
            const latencyMs = Date.now() - started;
            const responseBody = await res.text();
            const responseHeaders: Record<string, string> = {};
            res.headers.forEach((v, k) => { responseHeaders[k] = v; });
            return {
                request,
                response: { status: res.status, statusText: res.statusText, headers: responseHeaders, body: responseBody },
                error: null,
                latencyMs,
            };
        } catch (e) {
            return {
                request,
                response: null,
                error: e instanceof Error ? e.message : "발송 실패",
                latencyMs: Date.now() - started,
            };
        }
    }
}

function validateFieldSources(fields: PayloadFieldInput[]) {
    for (const f of fields) {
        if (f.valueSource === "static" && (f.staticValue == null || f.staticValue === "")) {
            throw new MediaError("MISSING_STATIC_VALUE", `필드 '${f.fieldKey}': static_value 필수`);
        }
        if (f.valueSource === "computed" && !f.computedKey) {
            throw new MediaError("MISSING_COMPUTED_KEY", `필드 '${f.fieldKey}': computed_key 필수`);
        }
        if (f.valueSource === "from_product_field" && !f.productFieldKey) {
            throw new MediaError("MISSING_PRODUCT_FIELD_KEY", `필드 '${f.fieldKey}': product_field_key 필수`);
        }
    }
}

function buildPayload(
    fields: Array<PayloadFieldInput | typeof mediaPayloadFields.$inferSelect>,
    context: Record<string, string>,
): Record<string, unknown> {
    const now = new Date();
    const computed: Record<string, string> = {
        now_iso: now.toISOString(),
        now_unix: String(Math.floor(now.getTime() / 1000)),
        today_ymd: now.toISOString().slice(0, 10),
        hmac_sig: "__placeholder_hmac__",
        ...context,
    };

    const out: Record<string, unknown> = {};
    for (const f of fields) {
        let value: string | null = null;
        if (f.valueSource === "static") value = f.staticValue ?? "";
        else if (f.valueSource === "computed") {
            const key = f.computedKey ?? "";
            value = computed[key] ?? context[key] ?? "";
        } else if (f.valueSource === "from_product_field") {
            value = context[f.productFieldKey ?? ""] ?? "";
        }

        if (f.transform && value != null) {
            value = applyTransform(value, f.transform);
        }
        out[f.fieldKey] = value;
    }
    return out;
}

async function hmacSign(secret: string, message: string): Promise<string> {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
    );
    const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
    return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
