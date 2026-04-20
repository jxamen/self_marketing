/**
 * 미션 검증에 사용되는 주문 수집 필드 카탈로그.
 *
 * 주문 시점에 자동 수집되어 order_field_values 에 저장되는 값들.
 * (실제 수집 로직은 Phase 2/3 에서 통합 예정. 현재는 계약 정의만.)
 *
 * kind:
 *  - "scalar": 단일 값 — field_exact / url_contains_all 의 field 토큰에서 사용 가능
 *  - "list":   JSON 배열 문자열 — field_list_contains 에서 사용 가능
 *
 * 새 수집 항목이 생기면 이 카탈로그에 추가 → VerificationTab 드롭다운에 자동 노출.
 */

export type FieldKind = "scalar" | "list";

export type CatalogField = {
    key: string;
    label: string;
    kind: FieldKind;
    description?: string;
};

/**
 * 네이밍 규칙:
 *  - 플레이스 수집: place_* (단일) / parking_lots (리스트)
 *  - 주변 명소 퀴즈 (카테고리별 고정 5개): nearby_{category}{1..5}
 *    category: hobby(취미/맛집), cafe(카페), tourist(관광), park(공원)
 *  - 광고주 입력: search_keyword, keyword 등 (수집과 별개, 주문 폼에서 입력)
 *  - 인기 키워드(popular_topic) 는 검색창 query/oquery 주입용 — 검증 카탈로그 제외
 */

/** 주변 명소 카테고리 — 각 5개 고정 */
const NEARBY_CATEGORIES = [
    { key: "hobby", label: "취미/맛집" },
    { key: "cafe", label: "카페" },
    { key: "tourist", label: "관광" },
    { key: "park", label: "공원" },
] as const;

function nearbyFields(): CatalogField[] {
    const out: CatalogField[] = [];
    for (const cat of NEARBY_CATEGORIES) {
        for (let i = 1; i <= 5; i++) {
            out.push({
                key: `nearby_${cat.key}${i}`,
                label: `주변 ${cat.label} ${i}위`,
                kind: "scalar",
                description: `주변 ${cat.label} 카테고리의 ${i}번째 명소명 (퀴즈 정답 소스)`,
            });
        }
    }
    return out;
}

export const PLACE_COLLECTION_FIELDS: CatalogField[] = [
    // ─── 플레이스 기본 정보 (네이버 플레이스 수집) ───
    { key: "pid", label: "플레이스 ID", kind: "scalar", description: "네이버 플레이스 고유 ID. URL 검증에 자주 사용" },
    { key: "place_name", label: "플레이스명", kind: "scalar", description: "상호/업체명" },
    { key: "place_tel", label: "전화번호", kind: "scalar", description: "업체 전화번호" },
    { key: "place_addr", label: "주소 (한 줄)", kind: "scalar", description: "도로명/지번 주소 풀 텍스트" },
    { key: "place_addr_road", label: "도로명 주소", kind: "scalar" },
    { key: "place_addr_jibun", label: "지번 주소", kind: "scalar" },

    // ─── 경로/거리 (네이버 길찾기 수집) ───
    { key: "quick_path_distance", label: "도보 걸음 수 (빠른 경로)", kind: "scalar", description: "네이버 길찾기의 도보 걸음 수" },
    { key: "walking_time_min", label: "도보 소요 시간(분)", kind: "scalar" },

    // ─── 주차장 (리스트) ───
    { key: "parking_lots", label: "주차장 목록", kind: "list", description: "플레이스 주변 주차장 이름 배열 (placeDetail.parkingLots 수집)" },

    // ─── 주변 명소 퀴즈 정답 (카테고리 × 1~5위) ───
    ...nearbyFields(),

    // ─── 광고주 입력 (주문 폼) ───
    { key: "search_keyword", label: "검색 키워드 (광고주 입력)", kind: "scalar", description: "주문 시 광고주가 지정한 검색어" },
    { key: "keyword", label: "키워드 (alias)", kind: "scalar", description: "search_keyword 와 동일하게 사용 가능" },
];

export function getScalarFields(): CatalogField[] {
    return PLACE_COLLECTION_FIELDS.filter((f) => f.kind === "scalar");
}

export function getListFields(): CatalogField[] {
    return PLACE_COLLECTION_FIELDS.filter((f) => f.kind === "list");
}

export function findCatalogField(key: string): CatalogField | null {
    return PLACE_COLLECTION_FIELDS.find((f) => f.key === key) ?? null;
}
