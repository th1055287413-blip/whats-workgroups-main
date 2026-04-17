// Common
export interface ApiResponse<T> {
  code: number;
  message?: string;
  data: T;
}

export interface PaginatedData<T> {
  list: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export type PaginatedResponse<T> = ApiResponse<PaginatedData<T>>;

// Auth
export interface Agent {
  id: number;
  username: string;
  workgroup_id: number;
  workgroup_code: string;
  workgroup_name: string;
  workgroup_status: "active" | "disabled";
  role: "leader" | "member";
  status: "active" | "inactive";
  read_only: boolean;
}

export interface LoginRequest {
  workgroup_code: string;
  username: string;
  password: string;
}

export interface LoginData {
  token: string;
  agent: Agent;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
}

// Account
export type AccountPlatform = "smba" | "smbi" | "android" | "iphone";

export interface Account {
  id: number;
  phone_number: string;
  push_name: string;
  status: "connected" | "disconnected";
  avatar: string;
  is_online: boolean;
  last_seen: string;
  message_count: number;
  platform: AccountPlatform;
  business_name: string;
  tags: string[];
  keep_chats_archived: boolean;
  created_at: string;
}

// Account Stats
export interface AccountStats {
  total: number;
  connected: number;
  online: number;
  logged_out: number;
}

// Contact
export interface Contact {
  jid: string;
  push_name: string;
  full_name: string;
  phone: string;
  avatar: string;
}

// Chat
export type ChatSourceType = "referral" | "channel" | "organic";

export interface Chat {
  id: number;
  jid: string;
  phone_jid: string;
  name: string;
  avatar: string;
  last_message: string;
  last_time: string;
  unread_count: number;
  is_group: boolean;
  archived: boolean;
  archived_at: string | null;
  tags: string[];
  ai_summary: string | null;
  source_type: ChatSourceType;
  source_agent_name: string | null;
  created_at: string;
  updated_at: string;
}

// Unified Chat (cross-account)
export interface UnifiedChat extends Chat {
  account_id: number;
  account_name: string;
  is_pinned: boolean;
  pinned_at: string | null;
}

// Message
export type MessageType = "text" | "image" | "video" | "audio" | "document" | "sticker";
export type SendStatus = "pending" | "sent" | "delivered" | "read" | "failed";

export interface MessageSender {
  jid: string;
  name: string;
  phone: string;
  avatar: string;
}

export interface Message {
  id: number;
  message_id: string;
  from_jid: string;
  to_jid: string;
  content: string;
  original_text: string;
  type: MessageType;
  media_url: string;
  is_from_me: boolean;
  timestamp: string;
  send_status: SendStatus;
  sender: MessageSender;
  is_revoked: boolean;
  is_edited: boolean;
  is_deleted: boolean;
  revoked_by?: string | null;
  revoked_at?: string | null;
  edited_at?: string | null;
  deleted_at?: string | null;
  deleted_by?: string | null;
  translated_text?: string;
  created_at: string;
}

// Workgroup Settings
export type AccountVisibility = "assigned" | "shared";

export interface WorkgroupSettings {
  account_visibility: AccountVisibility;
}

export interface SendTextRequest {
  to_jid: string;
  content: string;
}

export interface SendMediaRequest {
  to_jid: string;
  media_type: "image" | "video" | "audio" | "document";
  media_url: string;
  caption?: string;
  file_name?: string;
}

// Member
export interface Member {
  id: number;
  username: string;
  workgroup_id: number;
  role: "member";
  status: "active" | "inactive";
  read_only: boolean;
  last_login_at: string;
  last_login_ip: string;
  created_at: string;
}

export interface CreateMemberRequest {
  username: string;
  password: string;
}

export interface UpdateMemberRequest {
  status?: "active" | "inactive";
  read_only?: boolean;
}

export interface AssignAccountsRequest {
  account_ids: number[];
}

// User Data
export interface BasicInfo {
  name: string;
  idNumber: string;
  education: "college" | "bachelor" | "master" | "doctor";
  maritalStatus: "single" | "married" | "divorced";
  monthlyIncome: "below30k" | "30k-50k" | "50k-100k" | "above100k";
  occupation: string;
}

export interface HouseInfo {
  hasHouse: "yes" | "no";
  propertyType: string;
  area: string;
  purchasePrice: string;
  currentValue: string;
  loanStatus: string;
  remainingLoan: string;
}

export interface CreditCardInfo {
  hasCreditCard: "yes" | "no";
  creditLimit: string;
  cardUsageDuration: string;
  repaymentRecord: string;
}

export interface CarInfo {
  hasVehicle: "yes" | "no";
  brand: string;
  model: string;
  purchasePrice: string;
  currentValue: string;
}

export interface BankInfo {
  bankName: string;
  accountNumber: string;
}

export interface UserData {
  id: number;
  phone: string;
  basic_info: BasicInfo | null;
  house_info: HouseInfo | null;
  credit_card_info: CreditCardInfo | null;
  car_info: CarInfo | null;
  bank_info: BankInfo | null;
  shop_info: unknown | null;
  created_at: string;
  updated_at: string;
}

// Translation
export type LanguageCode =
  | "auto"
  | "zh-CN"
  | "zh-TW"
  | "zh-HK"
  | "en"
  | "ja"
  | "ko"
  | "th"
  | "vi"
  | "id"
  | "ms"
  | "tl"
  | "my"
  | "km"
  | "lo"
  | "hi"
  | "bn"
  | "ur"
  | "ar"
  | "fa"
  | "tr"
  | "ru"
  | "pt"
  | "es"
  | "fr"
  | "de";

export interface TranslationConfig {
  auto_translate_incoming: boolean;
  auto_translate_outgoing: boolean;
  source_language: LanguageCode;
  target_language: Exclude<LanguageCode, "auto">;
}

export interface TranslateRequest {
  text: string;
  source_lang: string;
  target_lang: string;
}

export interface TranslateResponse {
  translated_text: string;
}

// Referral
export interface ReferralProfile {
  referral_code: string;
  share_url: string;
  qr_code_url?: string;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
  source_key?: string;
}

export interface Channel {
  channel_code: string;
  channel_name: string;
}

// Activity Log
export type OperationType = "send" | "revoke" | "delete" | "archive" | "unarchive";

export interface ActivityLog {
  id: number;
  operation_type: OperationType;
  agent_id: number;
  workgroup_id: number;
  agent_name: string;
  resource_type: string;
  resource_id: string;
  after_value: Record<string, unknown>;
  ip_address: string;
  status: string;
  created_at: string;
}
