export enum AIContextType {
  GLOBAL = 'GLOBAL',
  GROUP = 'GROUP',
  PERSONAL = 'PERSONAL',
  FRIEND = 'FRIEND'
}

export type UIType = 'text' | 'TABLE' | 'SUMMARY_CARD' | 'BAR_CHART' | 'transaction_flow';

export interface AIChatMessage {
  id: string;
  session_id?: string;
  role: 'user' | 'assistant';
  text: string;
  message_text?: string;
  ui_type: UIType | null;
  data: Record<string, unknown> | null;
  response_json?: Record<string, unknown> | null;
  suggestions?: string[];
  createdAt: string;
}

export interface Session {
  id: string;
  user_id: string;
  title: string;
  is_archived: boolean;
  created_at: string;
}

export interface SendMessageRequest {
  message: string;
  session_id?: string | null;
  group_id?: string | null;
  friend_user_id?: string | null;
  month?: number;
  year?: number;
}
