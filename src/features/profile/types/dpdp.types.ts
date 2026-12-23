export interface DeleteAccountRequest {
  password?: string;
  confirmation_text: string;
  reason?: string;
  force?: boolean;
}

export interface DeleteAccountResponse {
  ok: boolean;
  message: string;
}

export interface UserDataExportResponse {
  export_meta: {
    generated_at: string;
    data_fiduciary: string;
    regulation: string;
    format_version: string;
  };
  profile: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    role: string;
    status: string;
    plan: string;
    currency: string;
    country_iso: string;
    created_at: string | null;
    is_email_verified: boolean;
    is_phone_verified: boolean;
  };
  preferences: {
    theme: string;
    language: string;
    timezone: string;
    notification_enabled: boolean;
    payment_method: string;
  } | null;
  consents: {
    consent_type: string;
    is_granted: boolean;
    policy_version: string;
    granted_at: string;
    revoked_at: string | null;
  }[];
  groups: {
    group_id: string;
    group_name: string;
    role: string;
    joined_at: string | null;
  }[];
  balances: {
    friend_id: string;
    currency: string;
    amount: number;
  }[];
  transactions: {
    transaction_id: string;
    owed_amount: number;
    created_at: string | null;
  }[];
}

export interface GrievanceOfficerResponse {
  officer_name: string;
  email: string;
  physical_address: string;
  acknowledgment_timeline: string;
  resolution_timeline: string;
  governing_law: string;
  statutory_rights: string[];
}
