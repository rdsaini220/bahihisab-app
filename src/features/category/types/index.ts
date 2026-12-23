export interface Category {
    id: string;
    name: string;
    description?: string | null;
    icon?: string;
    icon_type?: string;
    color?: string;
    transaction_type?: string;
    source: 'SYSTEM' | 'USER';
    parent_id?: string | null;
    group_id?: string | null;
    group_name?: string | null;
    organization_id?: string | null;
    is_active: boolean;
}

export interface PaginatedCategoriesResponse {
    items: Category[];
    meta: {
        page?: number;
        limit?: number;
        total?: number;
        totalPages?: number;
        hasNextPage?: boolean;
        hasPrevPage?: boolean;
    };
}

export type CategoryResponse = Category[] | PaginatedCategoriesResponse;
