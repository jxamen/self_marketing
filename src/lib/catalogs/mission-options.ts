/**
 * 체험단 미션 옵션 카탈로그 — 아이콘 뱃지로 표시
 *
 * 저장: products.mission_options_json = JSON 배열 (["banner","keyword",...])
 * 노출: 어드민 체크박스 그리드 + 클라이언트 주문서 안내 카드의 아이콘 행
 */

export const MISSION_OPTIONS = [
    { code: "banner",    label: "스폰서 배너",    icon: "🏷️", desc: "상단 스폰서 배너 노출 필수" },
    { code: "keyword",   label: "키워드 포함",    icon: "🔍", desc: "지정 키워드를 본문에 포함" },
    { code: "map",       label: "지도 첨부",      icon: "🗺️", desc: "방문 위치 지도 캡쳐 첨부" },
    { code: "text_1000", label: "1,000자 이상",   icon: "📝", desc: "본문 1,000자 이상 작성" },
    { code: "image_15",  label: "이미지 15장+",   icon: "🖼️", desc: "사진 15장 이상 첨부" },
    { code: "video",     label: "동영상 포함",    icon: "🎬", desc: "동영상 1개 이상 첨부" },
    { code: "link",      label: "링크 포함",      icon: "🔗", desc: "지정 URL 링크 본문 삽입" },
    { code: "no_ai",     label: "AI 사용 금지",   icon: "🚫", desc: "AI 생성 콘텐츠 사용 금지" },
] as const;

export type MissionOptionCode = (typeof MISSION_OPTIONS)[number]["code"];

export function parseMissionOptions(raw: string | null | undefined): MissionOptionCode[] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const valid = new Set<string>(MISSION_OPTIONS.map((o) => o.code));
        return parsed.filter((v): v is MissionOptionCode => typeof v === "string" && valid.has(v));
    } catch { return []; }
}

export function stringifyMissionOptions(codes: string[]): string {
    if (!codes.length) return "";
    return JSON.stringify(codes);
}

export function getMissionOption(code: string) {
    return MISSION_OPTIONS.find((o) => o.code === code);
}
