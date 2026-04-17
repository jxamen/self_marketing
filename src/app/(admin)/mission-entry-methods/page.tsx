"use client";

import { MissionEntryMethodsManager } from "@/components/mission-pages/MissionEntryMethodsManager";

export default function MissionEntryMethodsPage() {
    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">미션 시작 방식 관리</h1>
            </div>
            <MissionEntryMethodsManager />
        </div>
    );
}
