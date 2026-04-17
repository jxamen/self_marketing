"use client";

import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { FooterSimple } from "./FooterSimple";
import { FooterMultiColumn } from "./FooterMultiColumn";
import { FooterCentered } from "./FooterCentered";
import { FooterInlineLinks } from "./FooterInlineLinks";
import { FooterDark } from "./FooterDark";

/** 선택된 footer variant를 렌더. "none"이면 null 반환 */
export function ClientFooter() {
    const templates = useClientTemplates();
    const id = templates.footer;
    if (id === "none") return null;
    if (id === "multi-column") return <FooterMultiColumn />;
    if (id === "centered") return <FooterCentered />;
    if (id === "inline-links") return <FooterInlineLinks />;
    if (id === "dark") return <FooterDark />;
    return <FooterSimple />;
}
