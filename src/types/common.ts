export interface PaginationMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
  nextCursor?: string | null;
  prevCursor?: string | null;
  totalAmount?: number | null;
  userShareAmount?: number | null;
}

export interface PaginatedData<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  error: Record<string, unknown> | null;
  requestId?: string;
  meta?: PaginationMeta;
}

export interface ImageResponse {
  id: string;
  is_public: boolean;
  url: string;
  mime_type: string;
}
