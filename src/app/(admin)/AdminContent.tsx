"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSidebar } from "@/components/layout/SidebarContext";
import { loginRedirectPath } from "@/lib/utils/auth-redirect";

const HQ_ROLES = ["hq_admin", "hq_ops", "finance_ops", "rv_ops"];

export function AdminContent({ children }: { children: React.ReactNode }) {
    const { open } = useSidebar();
    const router = useRouter();
    const [authorized, setAuthorized] = useState(false);

    useEffect(() => {
        const role = localStorage.getItem("userRole");
        const token = localStorage.getItem("accessToken");

        if (!token) {
            router.replace(loginRedirectPath("/login"));
            return;
        }

        // JWT 만료 체크
        try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
                localStorage.removeItem("accessToken");
                localStorage.removeItem("refreshToken");
                localStorage.removeItem("userRole");
                router.replace(loginRedirectPath("/login"));
                return;
            }
        } catch {
            localStorage.removeItem("accessToken");
            router.replace(loginRedirectPath("/login"));
            return;
        }

        if (role && !HQ_ROLES.includes(role)) {
            if (role === "client") router.replace("/dashboard");
            else if (role === "ds_admin") router.replace("/distributor/dashboard");
            else router.replace("/login");
            return;
        }

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAuthorized(true);
    }, [router]);

    if (!authorized) {
        return (
            <main className="flex min-h-[calc(100vh-3.5rem)] flex-1 items-center justify-center" style={{ marginLeft: open ? "14rem" : 0 }}>
                <p className="text-[14px] text-muted">로딩 중...</p>
            </main>
        );
    }

    return (
        <main
            className="min-w-0 flex-1 overflow-hidden p-6 transition-[margin] duration-200"
            style={{ marginLeft: open ? "14rem" : 0 }}
        >
            <div className="mx-auto w-full max-w-[1720px]">
                {children}
            </div>
        </main>
    );
}
