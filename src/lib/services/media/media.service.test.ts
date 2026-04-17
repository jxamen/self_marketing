import { describe, expect, test } from "vitest";
import { applyTransform, MediaError } from "./media.service";

describe("applyTransform", () => {
    test("uppercase / lowercase / trim", () => {
        expect(applyTransform("hello", "uppercase")).toBe("HELLO");
        expect(applyTransform("WORLD", "lowercase")).toBe("world");
        expect(applyTransform("  x  ", "trim")).toBe("x");
    });

    test("format_date_ymd 는 YYYY-MM-DD 만 반환", () => {
        expect(applyTransform("2026-04-17T10:30:00Z", "format_date_ymd")).toBe("2026-04-17");
    });

    test("잘못된 날짜는 원본 반환", () => {
        expect(applyTransform("not a date", "format_date_ymd")).toBe("not a date");
    });

    test("format_date_iso 는 ISO 문자열", () => {
        const out = applyTransform("2026-04-17", "format_date_iso");
        expect(out.startsWith("2026-04-17")).toBe(true);
        expect(out.endsWith("Z")).toBe(true);
    });

    test("json_array_first — 배열 첫 요소", () => {
        expect(applyTransform('["a","b","c"]', "json_array_first")).toBe("a");
    });

    test("json_array_first — 빈 배열은 원본 반환", () => {
        expect(applyTransform("[]", "json_array_first")).toBe("[]");
    });

    test("json_array_first — 유효하지 않은 JSON 은 원본 반환", () => {
        expect(applyTransform("not-json", "json_array_first")).toBe("not-json");
    });

    test("to_number — 유효한 숫자 문자열", () => {
        expect(applyTransform("42", "to_number")).toBe("42");
        expect(applyTransform("3.14", "to_number")).toBe("3.14");
    });

    test("to_number — 비숫자는 원본 반환", () => {
        expect(applyTransform("abc", "to_number")).toBe("abc");
    });

    test("알 수 없는 transform 은 원본 반환", () => {
        expect(applyTransform("value", "unknown_transform")).toBe("value");
    });
});

describe("MediaError", () => {
    test("code 와 message 를 보존", () => {
        const e = new MediaError("CODE_EXISTS", "이미 사용 중");
        expect(e.code).toBe("CODE_EXISTS");
        expect(e.message).toBe("이미 사용 중");
        expect(e.name).toBe("MediaError");
        expect(e instanceof Error).toBe(true);
    });
});
