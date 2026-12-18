import type { FreeIdentity, PremiumDossier, ProfileInput } from "./schemas";

export type PremiumStatus = "locked" | "paid" | "generating" | "ready" | "failed";
export type ProductId = "premium" | "multiverse";
export type PurchaseStatus = "pending" | "paid" | "refunded" | "failed";

export interface UserRecord {
  id: string;
  email: string | null;
  credits: number;
  account_status: "active" | "deleted";
  created_at: string;
}

export interface ProfileRecord {
  id: string;
  user_id: string;
  first_name: string;
  age_range: string;
  interests: string[];
  personality: string[];
  occupation: string;
  ambition: string;
  motivation: string;
  core_drive: string;
  road_not_taken: string;
  consent_status: "none" | "photo_consented";
  photo_path: string | null;
  created_at: string;
}

export interface LifeRecord {
  id: string;
  user_id: string;
  profile_id: string;
  universe_id: string;
  character_name: string;
  character_title: string;
  free_identity: FreeIdentity;
  premium: PremiumDossier | null;
  premium_status: PremiumStatus;
  portrait_url: string | null;
  /** Reserved for the interactive simulation (phase three). */
  current_state: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PurchaseRecord {
  id: string;
  user_id: string;
  life_id: string;
  product: ProductId;
  provider: "stripe" | "mock" | "credit";
  provider_session_id: string;
  provider_payment_id: string | null;
  amount: number;
  currency: string;
  status: PurchaseStatus;
  created_at: string;
}

export interface GenerationLogRecord {
  id: string;
  life_id: string | null;
  user_id: string | null;
  provider: string;
  model: string;
  generation_type: "free_identity" | "premium_dossier" | "portrait";
  input_tokens: number;
  output_tokens: number;
  estimated_cost_usd: number;
  processing_ms: number;
  status: "success" | "error";
  error: string | null;
  created_at: string;
}

export interface LifeEventRecord {
  id: string;
  life_id: string;
  event_description: string;
  available_choices: string[];
  selected_choice: string | null;
  consequences: string | null;
  state_changes: Record<string, unknown>;
  created_at: string;
}

export interface NewProfile extends ProfileInput {
  userId: string;
  photoPath: string | null;
  consent: boolean;
}
