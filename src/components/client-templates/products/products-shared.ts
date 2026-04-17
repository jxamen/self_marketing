"use client";

export type ProductItem = {
    id: number;
    title: string;
    description: string | null;
    productType: string;
    productTypeName: string | null;
    subTypeCode: string | null;
    salePrice: number;
    minQuantity: number;
    maxQuantity: number;
    minDays: number;
};

export type ProductsPagination = { total: number; page: number; per_page: number; total_pages: number };

export type ProductsViewProps = {
    products: ProductItem[];
    pagination: ProductsPagination;
    loading: boolean;
    onPage: (n: number) => void;
};
