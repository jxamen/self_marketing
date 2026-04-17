"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDistributor } from "@/lib/contexts/DistributorContext";
import { useClientTheme } from "@/components/client/ClientThemeHead";
import { useClientTemplates } from "@/lib/templates/useClientTemplates";
import { LoginDefault } from "@/components/client-templates/login/LoginDefault";
import { LoginSplit } from "@/components/client-templates/login/LoginSplit";
import { LoginCardCentered } from "@/components/client-templates/login/LoginCardCentered";
import { LoginMinimal } from "@/components/client-templates/login/LoginMinimal";
import { LoginFullGradient } from "@/components/client-templates/login/LoginFullGradient";
import { LoginDark } from "@/components/client-templates/login/LoginDark";
import { TemplateColorScope } from "@/components/client-templates/TemplateColorScope";

const ALLOWED_ROLES = ["ds_admin", "client"];

export default function ClientLoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const returnTo = searchParams.get("returnTo");
    const distributor = useDistributor();
    const theme = useClientTheme();
    const templates = useClientTemplates();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const brandName = theme.brandName || distributor.name;
    const logoUrl = theme.logoKey
        ? `/api/v1/hq/distributors/${distributor.id}/design-upload?key=${encodeURIComponent(theme.logoKey)}`
        : "";

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });

            const json = await res.json() as { data?: { accessToken: string; refreshToken: string; user: { role: string; permissionsJson: string | null } }; error?: { message: string } };

            if (!res.ok) {
                setError(json.error?.message ?? "로그인에 실패했습니다");
                return;
            }

            const role = json.data!.user.role;
            if (!ALLOWED_ROLES.includes(role)) {
                setError("이 페이지에서 로그인할 수 없는 계정입니다.");
                return;
            }

            localStorage.setItem("accessToken", json.data!.accessToken);
            localStorage.setItem("refreshToken", json.data!.refreshToken);
            localStorage.setItem("userRole", role);
            localStorage.setItem("permissionsJson", json.data!.user.permissionsJson ?? "");

            const safeReturn = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : null;
            if (safeReturn) {
                router.push(safeReturn);
            } else {
                const isRewritten = !window.location.pathname.startsWith("/client/");
                const dashboardUrl = isRewritten ? "/dashboard" : "/client/dashboard";
                router.push(dashboardUrl);
            }
        } catch {
            setError("서버에 연결할 수 없습니다");
        } finally {
            setLoading(false);
        }
    }

    const props = {
        email, password, error, loading, brandName, logoUrl,
        onEmailChange: setEmail,
        onPasswordChange: setPassword,
        onSubmit: handleSubmit,
    };

    const variantNode =
        templates.login === "split" ? <LoginSplit {...props} /> :
        templates.login === "card-centered" ? <LoginCardCentered {...props} /> :
        templates.login === "minimal" ? <LoginMinimal {...props} /> :
        templates.login === "full-gradient" ? <LoginFullGradient {...props} /> :
        templates.login === "dark" ? <LoginDark {...props} /> :
        <LoginDefault {...props} />;
    return <TemplateColorScope slot="login">{variantNode}</TemplateColorScope>;
}
