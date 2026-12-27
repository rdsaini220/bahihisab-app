import { useMutation } from '@tanstack/react-query';
import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import { httpClient } from '@/core/lib/axios';
import type { ApiResponse } from '@/types/common';
import type { ItemType, LocalImageAsset, Product } from '@/types/pos';

export interface ProductListResponse {
  items: Product[];
  total: number;
}

export interface BarcodeLookupResponse {
  source: 'shop' | 'global_catalog';
  cache_hit: boolean;
  product: Product | null;
  suggestion: {
    barcode: string;
    name: string;
    brand?: string | null;
    category?: string | null;
    unit: string;
    mrp?: string | null;
    image_url?: string | null;
  } | null;
}

export interface ProductCreatePayload {
  item_type?: ItemType;
  name: string;
  barcode?: string | null;
  sku?: string | null;
  category?: string | null;
  unit?: string;
  is_loose_item?: boolean;
  purchase_price?: string;
  selling_price: string;
  wholesale_price?: string | null;
  mrp?: string | null;
  tax_rate?: string;
  opening_stock?: string;
  low_stock_threshold?: string;
  image_url?: string | null;
  metadata_json?: Record<string, unknown>;
}

export function useProducts(filters?: { search?: string; filter?: string; item_type?: ItemType }) {
  return useAppQuery<ProductListResponse>({
    queryKey: posQueryKeys.products.list(filters),
    endpoint: '/products',
    apiOptions: { params: filters },
    policy: 'list',
  });
}

export function useProduct(productId?: string) {
  return useAppQuery<Product>({
    queryKey: posQueryKeys.products.detail(productId ?? ''),
    endpoint: `/products/${productId}`,
    policy: 'detail',
    queryOptions: { enabled: Boolean(productId) },
  });
}

export function useBarcodeLookup(barcode?: string) {
  const clean = barcode?.trim() ?? '';
  return useAppQuery<BarcodeLookupResponse>({
    queryKey: posQueryKeys.products.barcode(clean),
    endpoint: `/products/barcode/${encodeURIComponent(clean)}`,
    policy: 'detail',
    queryOptions: { enabled: clean.length >= 4 },
  });
}

export function useCreateProduct() {
  return useAppMutation<Product, ProductCreatePayload>({
    endpoint: '/products',
    method: 'POST',
    invalidateKeys: [posQueryKeys.products.all, posQueryKeys.inventory.alerts],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Product saved',
  });
}

export function useUpdateProduct(productId: string) {
  return useAppMutation<Product, Partial<ProductCreatePayload>>({
    endpoint: `/products/${productId}`,
    method: 'PATCH',
    invalidateKeys: [
      posQueryKeys.products.all,
      posQueryKeys.products.detail(productId),
      posQueryKeys.inventory.alerts,
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Product updated',
  });
}

export interface ProductImageUploadResponse {
  attachment_id: string;
  image_url: string;
  original_bytes: number;
  compressed_bytes: number;
  saved_percent: number;
}

export function useUploadProductImage() {
  return useMutation<ProductImageUploadResponse, Error, LocalImageAsset>({
    mutationFn: async (asset) => {
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        name: asset.fileName || 'product.jpg',
        type: asset.mimeType || 'image/jpeg',
      } as unknown as Blob);

      const res = await httpClient.post<ApiResponse<ProductImageUploadResponse>>(
        '/products/image',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      return res.data.data;
    },
  });
}

export function useDeleteProduct() {
  return useAppMutation<void, { productId: string }>({
    endpoint: (vars) => `/products/${vars.productId}`,
    method: 'DELETE',
    invalidateKeys: [posQueryKeys.products.all, posQueryKeys.inventory.alerts],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Product deleted',
  });
}

export function useAdjustStock() {
  return useAppMutation<
    Record<string, unknown>,
    { productId: string; qty_change: string; batch_id?: string | null; allow_negative?: boolean }
  >({
    endpoint: (vars) => `/products/${vars.productId}/adjust-stock`,
    method: 'POST',
    invalidateKeys: [posQueryKeys.products.all, posQueryKeys.inventory.alerts],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Stock adjusted',
  });
}
