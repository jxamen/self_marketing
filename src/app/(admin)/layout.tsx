import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import { AdminContent } from "./AdminContent";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <SidebarProvider>
            <div className="min-h-screen bg-background">
                <Header />
                <div className="flex pt-14">
                    <Sidebar />
                    <AdminContent>{children}</AdminContent>
                </div>
            </div>
        </SidebarProvider>
    );
}
