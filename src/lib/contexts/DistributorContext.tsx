"use client";

import { createContext, useContext, type ReactNode } from "react";

export type DistributorInfo = {
    id: number;
    name: string;
    domain: string | null;
    status: string;
    contactName: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    themeJson: string | null;
};

const DistributorContext = createContext<DistributorInfo | null>(null);

export function DistributorProvider({
    distributor,
    children,
}: {
    distributor: DistributorInfo;
    children: ReactNode;
}) {
    return (
        <DistributorContext.Provider value={distributor}>
            {children}
        </DistributorContext.Provider>
    );
}

export function useDistributor(): DistributorInfo {
    const ctx = useContext(DistributorContext);
    if (!ctx) throw new Error("useDistributor must be used within DistributorProvider");
    return ctx;
}
