"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useClientTheme } from "@/components/client/ClientThemeHead";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { RegisterDefault } from "@/components/client-templates/register/RegisterDefault";
import { RegisterSplit } from "@/components/client-templates/register/RegisterSplit";
import { RegisterCardCentered } from "@/components/client-templates/register/RegisterCardCentered";
import { RegisterStepped } from "@/components/client-templates/register/RegisterStepped";
import { RegisterMinimal } from "@/components/client-templates/register/RegisterMinimal";
import { RegisterDark } from "@/components/client-templates/register/RegisterDark";
import type { RegisterForm } from "@/components/client-templates/register/register-shared";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";

export default function ClientSignupPage() {
    const router = useRouter();
    const distributor = useDistributor();
    const theme = useClientTheme();
    const templates = useClientTemplates();
    const [form, setForm] = useState<RegisterForm>({ email: "", password: "", passwordConfirm: "", name: "", phone: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const brandName = theme.brandName || distributor.name;
    const logoUrl = theme.logoKey
        ? `/api/v1/hq/distributors/${distributor.id}/design-upload?key=${encodeURIComponent(theme.logoKey)}`
        : "";

    const handleChange = (field: keyof RegisterForm, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setError("");
    };

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");

        if (form.password.length < 8) { setError("비밀번호는 8자 이상이어야 합니다"); return; }
        if (form.password !== form.passwordConfirm) { setError("비밀번호가 일치하지 않습니다"); return; }

        setLoading(true);

        try {
            const res = await fetch("/api/v1/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: form.email,
                    password: form.password,
                    name: form.name,
                    role: "client",
                }),
            });

            const json = await res.json() as { error?: { message: string } };

            if (!res.ok) {
                setError(json.error?.message ?? "회원가입에 실패했습니다");
                return;
            }

            router.push("/login?registered=true");
        } catch {
            setError("서버에 연결할 수 없습니다");
        } finally {
            setLoading(false);
        }
    }

    const props = {
        form, error, loading, brandName, logoUrl,
        onChange: handleChange,
        onSubmit: handleSubmit,
    };

    const variantNode =
        templates.register === "split" ? <RegisterSplit {...props} /> :
        templates.register === "card-centered" ? <RegisterCardCentered {...props} /> :
        templates.register === "stepped" ? <RegisterStepped {...props} /> :
        templates.register === "minimal" ? <RegisterMinimal {...props} /> :
        templates.register === "dark" ? <RegisterDark {...props} /> :
        <RegisterDefault {...props} />;
    return <TemplateColorScope slot="register">{variantNode}</TemplateColorScope>;
}
