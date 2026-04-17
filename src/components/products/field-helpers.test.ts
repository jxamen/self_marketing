import { describe, expect, test } from "vitest";
import {
    parseCond,
    stringifyCond,
    parseOptionsValue,
    stringifyOptions,
    createEmptyField,
    autoFieldKey,
    type ParsedCondition,
} from "./field-helpers";

describe("parseCond", () => {
    test("빈 문자열은 기본값", () => {
        expect(parseCond("")).toEqual({ field: "", op: "eq", value: "" });
    });

    test("유효한 JSON 파싱", () => {
        expect(parseCond('{"field":"type","op":"eq","value":"visit"}'))
            .toEqual({ field: "type", op: "eq", value: "visit" });
    });

    test("배열 value 는 콤마 구분 문자열로 변환", () => {
        expect(parseCond('{"field":"kind","op":"in","value":["a","b","c"]}'))
            .toEqual({ field: "kind", op: "in", value: "a,b,c" });
    });

    test("잘못된 JSON 은 기본값", () => {
        expect(parseCond("not json")).toEqual({ field: "", op: "eq", value: "" });
    });

    test("알 수 없는 op 는 eq 로 기본화 (타입 가드)", () => {
        expect(parseCond('{"field":"x","op":"unsafe","value":"v"}').op).toBe("eq");
    });

    test("value 누락 시 빈 문자열", () => {
        expect(parseCond('{"field":"x","op":"truthy"}').value).toBe("");
    });
});

describe("stringifyCond", () => {
    test("field 가 비어있으면 빈 문자열", () => {
        expect(stringifyCond({ field: "", op: "eq", value: "x" })).toBe("");
    });

    test("truthy/falsy 는 value 미포함", () => {
        expect(stringifyCond({ field: "x", op: "truthy", value: "ignored" }))
            .toBe('{"field":"x","op":"truthy"}');
    });

    test("in/nin 은 value 를 배열로 직렬화", () => {
        expect(stringifyCond({ field: "x", op: "in", value: "a, b, c" }))
            .toBe('{"field":"x","op":"in","value":["a","b","c"]}');
    });

    test("in 의 빈 값은 배열에서 제외", () => {
        expect(stringifyCond({ field: "x", op: "in", value: "a,,b" }))
            .toBe('{"field":"x","op":"in","value":["a","b"]}');
    });

    test("eq/ne 는 문자열 value 유지", () => {
        expect(stringifyCond({ field: "x", op: "eq", value: "v" }))
            .toBe('{"field":"x","op":"eq","value":"v"}');
    });

    test("parseCond ↔ stringifyCond 왕복 (eq)", () => {
        const cond: ParsedCondition = { field: "type", op: "eq", value: "visit" };
        expect(parseCond(stringifyCond(cond))).toEqual(cond);
    });
});

describe("parseOptionsValue", () => {
    test("빈 문자열은 빈 배열", () => {
        expect(parseOptionsValue("")).toEqual([]);
    });

    test("JSON 배열 문자열 파싱", () => {
        expect(parseOptionsValue('["방문","상품"]')).toEqual(["방문", "상품"]);
    });

    test("콤마 구분 문자열 fallback", () => {
        expect(parseOptionsValue("방문, 상품, 배송")).toEqual(["방문", "상품", "배송"]);
    });

    test("{label,value} 객체 배열 — label 우선", () => {
        expect(parseOptionsValue('[{"label":"A","value":"a"},{"label":"B","value":"b"}]'))
            .toEqual(["A", "B"]);
    });

    test("잘못된 JSON 은 콤마 분리로 fallback", () => {
        expect(parseOptionsValue("[invalid")).toEqual(["[invalid"]);
    });
});

describe("stringifyOptions", () => {
    test("빈 배열은 빈 문자열", () => {
        expect(stringifyOptions([])).toBe("");
    });

    test("문자열 배열 → JSON", () => {
        expect(stringifyOptions(["A", "B"])).toBe('["A","B"]');
    });

    test("앞뒤 공백 제거", () => {
        expect(stringifyOptions([" A ", "B "])).toBe('["A","B"]');
    });
});

describe("createEmptyField", () => {
    test("기본 groupCode 는 basic", () => {
        expect(createEmptyField(0).groupCode).toBe("basic");
    });

    test("fieldType 기본값은 TEXT", () => {
        expect(createEmptyField(0).fieldType).toBe("TEXT");
    });

    test("isRequired 기본값은 1 (필수)", () => {
        expect(createEmptyField(0).isRequired).toBe(1);
    });

    test("sortOrder 전달", () => {
        expect(createEmptyField(5, "custom_x").sortOrder).toBe(5);
        expect(createEmptyField(5, "custom_x").groupCode).toBe("custom_x");
    });
});

describe("autoFieldKey", () => {
    test("공백을 언더스코어로 변환", () => {
        expect(autoFieldKey("Place URL", 0)).toBe("Place_URL");
    });

    test("연속 공백도 단일 언더스코어", () => {
        expect(autoFieldKey("a   b", 0)).toBe("a_b");
    });

    test("빈 라벨은 field_{idx+1}", () => {
        expect(autoFieldKey("", 0)).toBe("field_1");
        expect(autoFieldKey("   ", 4)).toBe("field_5");
    });

    test("한글 라벨도 그대로 유지 (공백만 치환)", () => {
        expect(autoFieldKey("플레이스 URL", 0)).toBe("플레이스_URL");
    });
});
