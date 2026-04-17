// useSearchParams 사용 페이지 포함 — prerender 스킵
export const dynamic = "force-dynamic";

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-screen flex-col bg-background">
            <div className="flex flex-1 items-center justify-center px-4">
                <div className="w-full max-w-md">
                    {children}
                </div>
            </div>
            <footer className="border-t border-border px-8 py-6 text-[12px] text-muted">
                <div className="mx-auto max-w-md">
                    <p>Copyright &copy; 2026 셀프마케팅. All Rights Reserved.</p>
                </div>
            </footer>
        </div>
    );
}
