import { z } from "zod";
import { hmacSha256 } from "@/lib/utils/crypto";
import type { VerificationRule } from "./types";

const extraFieldSchema = z.object({
    /** 폼 필드 이름 (어드민 용, 서버 전송 form field key) */
    name: z.string().min(1).max(50),
    /** 폼 필드 값 (서버에서 이 값으로 무엇을 탐지할지 식별) */
    value: z.string().max(200),
});

const configSchema = z.object({
    /** 이미지 검증 외부 서버 endpoint. 미설정 시 즉시 pending 저장 (수동 검수). */
    verifyEndpoint: z.string().url().max(500).nullable().optional(),
    /** HMAC 서명용 secret (옵션). 외부 서버와 약속된 값. */
    hmacSecret: z.string().max(500).nullable().optional(),
    /** timeout 초 (기본 15s) */
    timeoutSec: z.number().int().min(1).max(60).default(15),
    /**
     * 외부 서버로 보낼 추가 form 필드들 (name → value 맵).
     * 예: [{name:"target", value:"place_heart"}, {name:"context", value:"save_verified"}]
     * 어드민이 자유롭게 추가/삭제. 서버는 이 값들을 받아 탐지 로직 분기.
     */
    extraFields: z.array(extraFieldSchema).max(20).default([]),
});

type Config = z.infer<typeof configSchema>;

/**
 * 이미지 업로드 → 외부 검증 서버로 forward → 응답 기반 확정/거부.
 *
 * 서버 API 계약:
 *   POST {verifyEndpoint}
 *   headers: Content-Type: multipart/form-data, X-HMAC-Signature (옵션)
 *   body: multipart[image=<file>]
 *   response JSON: { ok: boolean, reason?: string }
 *
 * verifyEndpoint 가 없으면 pending 으로 저장 (수동 검수 대기).
 */
export const imageUploadRule: VerificationRule<Config> = {
    code: "image_upload",
    label: "이미지 업로드 검증",
    description: "캡쳐 이미지를 외부 검증 서버로 전송하여 즉시 판정. 서버 URL 미설정 시 수동 검수 대기 상태로 저장",
    inputType: "image",
    configSchema,
    verify: async (config, input) => {
        if (!input.file) return { ok: false, reason: "이미지를 업로드하세요" };
        if (!config.verifyEndpoint) {
            // 외부 서버 미연동 → pending
            return { ok: true, pending: true };
        }

        const fd = new FormData();
        fd.append("image", input.file);
        for (const ef of config.extraFields ?? []) {
            fd.append(ef.name, ef.value);
        }

        const headers: Record<string, string> = {};
        if (config.hmacSecret) {
            // body 해시 서명은 multipart 특성상 부정확 → endpoint+timestamp 서명으로 대체
            const ts = String(Date.now());
            const sig = await hmacSha256(config.hmacSecret, `${config.verifyEndpoint}:${ts}`);
            headers["X-Timestamp"] = ts;
            headers["X-HMAC-Signature"] = sig;
        }

        const controller = new AbortController();
        const to = setTimeout(() => controller.abort(), config.timeoutSec * 1000);
        try {
            const res = await fetch(config.verifyEndpoint, {
                method: "POST",
                headers,
                body: fd,
                signal: controller.signal,
            });
            if (!res.ok) {
                return { ok: false, reason: `검증 서버 오류 (HTTP ${res.status})` };
            }
            const json = await res.json() as { ok?: boolean; reason?: string };
            if (json.ok === true) return { ok: true };
            return { ok: false, reason: json.reason ?? "이미지 검증 실패" };
        } catch (e) {
            if (e instanceof Error && e.name === "AbortError") {
                return { ok: false, reason: "검증 서버 타임아웃" };
            }
            return { ok: false, reason: "검증 서버 연결 실패" };
        } finally {
            clearTimeout(to);
        }
    },
};
