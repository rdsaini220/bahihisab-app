import { httpClient as apiClient } from '@/core/lib/axios';
import { queryKeys } from '@/core/constants/queryKeys';
import { useMutation } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { ApiResponse } from '@/types/common';
import { logger } from '@/core/lib/logger';

/**
 * Supported file categories for attachments
 */
export enum FileCategory {
    RECEIPT = "RECEIPT",
    PROFILE_PIC = "PROFILE_PIC",
    GROUP_ICON = "GROUP_ICON",
    CHAT_ATTACHMENT = "CHAT_ATTACHMENT",
    EXPORT_REPORT = "EXPORT_REPORT",
    ORG_LOGO = "ORG_LOGO",
    SETTLEMENT = "SETTLEMENT",
    RECURRING_TRANSACTION = "RECURRING_TRANSACTION",
    AI_CONVERSATION = "AI_CONVERSATION",
    IMPORT_DATA = "IMPORT_DATA",
}

export interface AttachmentUploadParams {
    fileUri: string;
    entity_type: FileCategory;
    related_entity_id: string;
    is_public?: boolean;
    mimeType?: string; // Optional: use picker's mimeType if available
    fileName?: string; // Optional: custom name
}

export interface GetUploadInfoResponse {
    attachment_id: string;
    upload_url: string;
    storage_key: string;
    expires_in: number;
}

export interface AttachmentCompleteResponse {
    id: string;
    url: string;
    storage_key: string;
    file_name: string;
    mime_type: string;
    file_size_kb: number;
    storage_provider: string;
    entity_type: string;
    related_entity_id: string;
    is_public: boolean;
    created_by: string;
}

/**
 * Helper to extract filename and mime type from URI
 */
const getFileInfo = (uri: string) => {
    const file_name = uri.split('/').pop() || 'file_' + Date.now();
    const extension = file_name.split('.').pop()?.toLowerCase();

    let mime_type = 'application/octet-stream';
    if (extension === 'jpg' || extension === 'jpeg') mime_type = 'image/jpeg';
    else if (extension === 'png') mime_type = 'image/png';
    else if (extension === 'gif') mime_type = 'image/gif';
    else if (extension === 'webp') mime_type = 'image/webp';
    else if (extension === 'pdf') mime_type = 'application/pdf';
    else if (extension === 'csv') mime_type = 'text/csv';
    else if (extension === 'xlsx') mime_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    else if (extension === 'xls') mime_type = 'application/vnd.ms-excel';

    return { file_name, mime_type };
};

/**
 * Global hook for image/file uploading.
 * Handles the 3-step process:
 * 1. Get signed upload URL from backend
 * 2. Upload file directly to storage (GCS)
 * 3. Notify backend that upload is complete
 */
export const useImageUpload = (onProgress?: (pct: number) => void) => {
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    /**
     * Helper Function: Manual Completion
     * Iska use tab karein jab transaction ID baad mein mile
     */
    const completeUpload = async (attachment_id: string, related_entity_id: string) => {
        const res = await apiClient.patch<ApiResponse<AttachmentCompleteResponse>>(
            `/attachments/${attachment_id}/complete`,
            { related_entity_id } // Backend expects this to link the entity
        );
        return res.data.data;
    };

    const mutation = useMutation<AttachmentCompleteResponse | GetUploadInfoResponse, Error, AttachmentUploadParams>({
        mutationFn: async (params: AttachmentUploadParams) => {
            const { fileUri, entity_type, related_entity_id, is_public = false, mimeType: providedMimeType, fileName: providedFileName } = params;

            // 1. Pre-check
            const file = new File(fileUri);
            const fileInfo = await file.info();
            if (fileInfo.exists && fileInfo.size && fileInfo.size > MAX_SIZE) {
                throw new Error(`File too large. Max limit 10MB.`);
            }

            // Determine mime type and file name
            const { file_name: defaultName, mime_type: defaultMime } = getFileInfo(fileUri);
            const final_mime_type = providedMimeType || defaultMime;
            const final_file_name = providedFileName || defaultName;

            // 2. Step 1: Get Signed URL
            const infoRes = await apiClient.post<ApiResponse<GetUploadInfoResponse>>(
                '/attachments/get-upload-info',
                {
                    file_name: final_file_name,
                    mime_type: final_mime_type,
                    entity_type,
                    related_entity_id: related_entity_id || null,
                    is_public
                }
            );
            const info = infoRes.data.data;

            // 3. Step 2: Storage Upload
            // React Native mein fetch().blob() unstable ho sakta hai, XHR use karein binary data ke liye
            const blob = await new Promise<Blob>((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.onload = function () {
                    resolve(xhr.response);
                };
                xhr.onerror = function (e) {
                    logger.error("XHR Blob conversion failed:", e);
                    reject(new TypeError("Network request failed"));
                };
                xhr.responseType = "blob";
                xhr.open("GET", fileUri, true);
                xhr.send(null);
            });

            logger.info(`[useImageUpload] Uploading blob: size=${blob.size}, type=${final_mime_type}`);

            // GCS signed URL PUT requires binary body. 
            // Axios in RN sometimes corrupts binary data, fetch is safer for direct storage PUT.
            const response = await fetch(info.upload_url, {
                method: 'PUT',
                body: blob,
                headers: {
                    'Content-Type': final_mime_type,
                },
            });

            if (!response.ok) {
                const errorText = await response.text();
                logger.error("[useImageUpload] Storage Upload Failed:", errorText);
                throw new Error(`Failed to upload file to storage: ${response.status}`);
            }

            // 4. Step 3: Auto-Complete (sirf agar ID provide ki gayi ho)
            if (related_entity_id) {
                return await completeUpload(info.attachment_id, related_entity_id);
            }

            // Return info with attachment_id to be used later
            return info;
        },
        retry: 1,
        onError: (err: Error) => {
            logger.error("Upload Error:", err.message);
        }
    });

    // Hum mutation ke saare properties (...mutation) aur hamara naya function return kar rahe hain
    return {
        ...mutation,
        completeUpload
    };
};

/**
 * Hook to fetch signed URL for a private attachment
 */
export const useAttachmentUrl = (attachmentId?: string) => {
    return useAppQuery<{ url: string }>({
        queryKey: queryKeys.attachmentUrl(attachmentId),
        endpoint: `/attachments/${attachmentId}/url`,
        queryOptions: {
            enabled: !!attachmentId,
            staleTime: 12 * 60 * 1000, // 12 mins (Signed URLs typically expire in 15 mins)
        }
    });
}
