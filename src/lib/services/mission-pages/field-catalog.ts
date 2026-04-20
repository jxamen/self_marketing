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

export const PLACE_COLLECTION_FIELDS: CatalogField[] = [
    // ─── 플레이스 기본 정보 (네이버 플레이스에서 수집) ───
    { key: "pid", label: "플레이스 ID (pid)", kind: "scalar", description: "네이버 플레이스 고유 ID. URL 검증 시 자주 사용" },
    { key: "place_name", label: "플레이스명", kind: "scalar", description: "상호/업체명" },
    { key: "place_tel", label: "전화번호", kind: "scalar", description: "업체 전화번호 (숫자 + 하이픈)" },
    { key: "place_addr", label: "주소 (한 줄)", kind: "scalar", description: "도로명/지번 주소 풀 텍스트" },
    { key: "place_addr_road", label: "도로명 주소", kind: "scalar" },
    { key: "place_addr_jibun", label: "지번 주소", kind: "scalar" },

    // ─── 경로/거리 (길찾기) ───
    { key: "quick_path_distance", label: "도보 걸음 수 (빠른 경로)", kind: "scalar", description: "네이버 길찾기에서 측정된 도보 걸음 수" },
    { key: "walking_time_min", label: "도보 소요 시간(분)", kind: "scalar" },

    // ─── 주변 정보 (리스트) ───
    { key: "parking_lots", label: "주차장 이름 목록", kind: "list", description: "플레이스 근처 주차장 이름 배열" },
    { key: "nearby_places", label: "주변 명소 목록", kind: "list", description: "플레이스 반경 내 주요 명소/상호 배열" },
    { key: "bus_stops", label: "주변 정류장 목록", kind: "list", description: "도보 접근 가능한 버스/지하철 정류장" },

    // ─── 검색 키워드 / 광고주 입력값 ───
    { key: "search_keyword", label: "검색 키워드", kind: "scalar", description: "미션 시작 시 사용할 검색어 (광고주 입력)" },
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
