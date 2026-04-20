/**
 * 미션 페이지 검증 규칙 — 플러그인 인터페이스.
 * 신규 규칙을 추가하려면:
 *   1) 이 디렉토리에 module 파일 생성 (각 파일이 하나의 규칙)
 *   2) configSchema (Zod) + verify 함수 export
 *   3) index.ts 의 REGISTRY 에 등록
 */

import type { z } from "zod";

export type VerifyInput = {
    answer?: string;
    /** 외부 검증 서버로 보낼 파일 (image_upload 용) */
    file?: File | Blob;
};

export type OrderVerificationData = {
    /** 단일 값 필드 (order_field_values 원본) — place_tel, place_addr, pid, quick_path_distance 등 */
    fields: Record<string, string>;
    /** 배열 필드 — field_value 가 JSON 배열 문자열일 때 파싱해서 제공 (parking_lots, nearby_places 등) */
    lists: Record<string, string[]>;
};

export type VerifyResult = {
    ok: boolean;
    /** 외부 서버 검증 등 시간이 걸리는 경우 pending 으로 저장 */
    pending?: boolean;
    reason?: string;
};

/**
 * 참여자 입력 UI 힌트:
 *  - "text": 텍스트 한 줄 입력 (전화번호, 이름 등)
 *  - "url": URL 입력
 *  - "image": 이미지 업로드
 */
export type InputType = "text" | "url" | "image";

export type VerificationRule<TConfig> = {
    code: string;
    label: string;
    description: string;
    inputType: InputType;
    /** Zod 스키마 — config 검증용 */
    configSchema: z.ZodType<TConfig>;
    /** 런타임 검증 함수 */
    verify: (config: TConfig, input: VerifyInput, orderData: OrderVerificationData) => Promise<VerifyResult>;
};
