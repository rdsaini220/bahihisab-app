export interface GroupMember {
  user_id: string;
  name: string;
}

export interface ImportInitResponse {
  success: boolean;
  import_id: string;
  column_mapping_required: boolean;
  file_columns?: string[] | null;
  group_columns?: GroupMember[] | null;
  suggested_mapping?: Record<string, string> | null;
  detected_format?: string | null;
  total_rows?: number | null;
  estimated_duplicates?: number | null;
  total_spend?: number | null;
  date_range?: string | null;
}

export interface ImportProcessPayload {
  mapping: Record<string, string>;
  data_type?: string;
}

export interface ImportProcessResponse {
  success: boolean;
  message: string;
}
