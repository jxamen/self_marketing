"use client";

import type { ReactNode, CSSProperties } from "react";
import { useTemplateColor } from "@/lib/templates/useClientTemplates";
import { shade } from "@/lib/templates/color-utils";
import type { TemplateSlot } from "@/lib/templates/client-templates";

/**
 * 페이지 컨테이너에 슬롯 컬러를 CSS 변수로 주입.
 * 내부 모든 bg-primary, text-primary 등이 자동으로 지정 컬러로 전환된다.
 * 컬러 미설정 시 자식만 그대로 렌더(오버헤드 0).
 */
export function TemplateColorScope({ slot, children, className = "" }: { slot: TemplateSlot; children: ReactNode; className?: string }) {
    const color = useTemplateColor(slot);
    if (!color) return <>{children}</>;
    const style: CSSProperties = {
        ["--color-primary" as string]: color,
        ["--color-primary-hover" as string]: shade(color, -10),
        ["--color-primary-foreground" as string]: "#ffffff",
    };
    return <div style={style} className={className || "contents"}>{children}</div>;
}
