"use client";

import { useParams } from "next/navigation";
import { MissionPageEditor } from "@/components/mission-pages/MissionPageEditor";

export default function EditMissionPage() {
    const { id } = useParams<{ id: string }>();
    return <MissionPageEditor pageId={Number(id)} />;
}
