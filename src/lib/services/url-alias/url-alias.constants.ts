/**
 * 별칭으로 사용할 수 없는 예약어
 *   - 시스템 경로: api, _next 등
 *   - 보안: login, signup 같은 인증 경로는 canonical 그대로 유지
 *   - 기능 경로: 총판/본사 공용 진입점
 */
export const RESERVED_ALIASES = new Set<string>([
    "api",
    "_next",
    "favicon.ico",
    "static",
    "public",
    "client",
    "distributor",
    "admin",
    "hq",
    "login",
    "signup",
    "logout",
    "verify-email",
    "forgot-password",
    "reset-password",
]);

/**
 * canonical 경로 중 별칭으로 바꿀 수 있는 것들
 *   - 인증/시스템 경로는 canonical 유지 (보안)
 *   - 사용자가 자유롭게 별명 붙일 수 있는 기능 페이지만 허용
 */
export const ALIASABLE_CANONICALS: Record<"client" | "distributor", string[]> = {
    client: [
        "dashboard",
        "products",
        "orders",
        "wallet",
        "charge",
        "profile",
        "notices",
        "faqs",
    ],
    distributor: [
        "dashboard",
        "products",
        "orders",
        "members",
        "wallet",
        "charge",
        "profile",
    ],
};

/**
 * 별칭 허용 문자 — 보안상 엄격하게 제한
 *   - 소문자 영문자 시작 필수 (숫자/기호 시작 금지)
 *   - 중간: 영문 소문자, 숫자, 하이픈(-), 언더스코어(_)
 *   - 끝: 영문 소문자 또는 숫자 (기호로 끝 금지)
 *   - 길이 2~40
 *   - 연속된 기호 금지 ("--", "__", "-_" 등)
 *
 * 이 정규식 하나로 HTML 태그(<>), 공백, 경로 구분자(/), 쿼리(?),
 * 앵커(#), 한글, 특수문자 모두 자동 차단됨.
 */
export const ALIAS_PATTERN = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/;

/** 길이 제약: 2~40자 */
export const ALIAS_MIN_LENGTH = 2;
export const ALIAS_MAX_LENGTH = 40;

/** HTML 태그·엔티티 감지용 (추가 방어) */
export const HTML_DANGER_PATTERN = /[<>&"'`\\]/;
