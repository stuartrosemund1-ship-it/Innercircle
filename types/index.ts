export type ConnectionStatus = 'pending' | 'accepted' | 'declined' | 'blocked';
export type RecommendationVisibility = 'private' | 'connections' | 'circle';
export type RecommendationStatus = 'active' | 'withdrawn';
export type IntroductionStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';
export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';
export type NotificationType =
  | 'connection_request' | 'connection_accepted' | 'recommendation_shared'
  | 'introduction_request' | 'introduction_accepted' | 'introduction_declined'
  | 'message' | 'invitation_accepted' | 'reference_request'
  | 'service_request' | 'service_request_update' | 'application_update' | 'report_resolved'
  | 'life_team_ask' | 'life_team_reply';
export type ServiceRequestStatus = 'pending' | 'accepted' | 'declined' | 'proposed' | 'completed' | 'cancelled';
export type ApplicationStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type PricingUnit = 'per_hour' | 'per_session' | 'per_project' | 'fixed';
export type ReferenceStatus = 'requested' | 'confirmed' | 'declined';
export type PriceCurrency = 'GBP' | 'USD' | 'EUR';
export type SocialPlatform = 'instagram' | 'facebook' | 'tiktok' | 'linkedin' | 'youtube' | 'x' | 'website';
export type SocialLinks = Partial<Record<SocialPlatform, string>>;
export type ProfessionalCategory =
  | 'Personal Training and Fitness' | 'Health and Wellbeing'
  | 'Accountants and Financial Advisers' | 'Lawyers' | 'Electricians and Plumbers'
  | 'Home Maintenance' | 'Cleaners and Gardeners' | 'Hairdressers and Beauty'
  | 'Mechanics and Automotive' | 'Childcare and Family Services' | 'Pet Care'
  | 'Technology Support' | 'Other Services';
export type TrustLabel = 'recommended' | 'introduced' | 'personally_trusted';
export interface NotificationPreferences {
  requests: boolean;
  introductions: boolean;
  references: boolean;
  applications: boolean;
  reports: boolean;
}
export interface PortfolioItem { title: string; caption: string; }
export interface PrivacySettings {
  profileVisibility: 'connections' | 'circle' | 'private';
  showNameOnRecommendations: boolean;
  acceptIntroductions: boolean;
  showProfessionalRelationships: 'connections' | 'none';
}
export type ReportTargetType = 'person' | 'professional' | 'job_media';
export type JobMediaKind = 'image' | 'video' | 'summary';
export type JobMediaTemplate = 'before_after' | 'progress' | 'case_summary' | 'portfolio';
export type MediaConsent = 'pending' | 'approved' | 'declined';
export type ReportReason = 'harassment' | 'spam_or_scam' | 'false_credentials' | 'inappropriate_content' | 'safety' | 'other';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export interface Profile {
  id: string; email: string; full_name: string; avatar_url: string | null;
  bio: string | null; city: string | null; interests: string[];
  privacy: PrivacySettings; notification_preferences: NotificationPreferences;
  onboarding_completed: boolean; is_admin: boolean;
  terms_accepted_at: string | null; created_at: string;
}
export interface Report {
  id: string; reporter_id: string; target_type: ReportTargetType;
  target_profile_id: string | null; target_professional_id: string | null; target_media_id: string | null;
  reason: ReportReason; details: string | null; status: ReportStatus;
  resolution_note: string | null; created_at: string; resolved_at: string | null;
  resolved_by: string | null;
}
export interface Connection {
  id: string; requester_id: string; recipient_id: string; status: ConnectionStatus;
  created_at: string; updated_at: string;
}
export interface Professional {
  id: string; owner_user_id: string | null; created_by: string; name: string;
  category: ProfessionalCategory; bio: string | null; location: string | null;
  website: string | null; contact_email: string | null; contact_phone: string | null;
  experience: string | null; availability: string | null; avatar_url: string | null;
  years_experience: number | null; licence_number: string | null; licence_issuer: string | null;
  service_area: string | null; photo_id_path: string | null; insurance_doc_path: string | null;
  qualification_doc_path: string | null; conduct_accepted_at: string | null;
  application_status: ApplicationStatus; application_rejection_reason: string | null;
  application_submitted_at: string | null; application_reviewed_at: string | null;
  price_min: number | null; price_max: number | null; currency: PriceCurrency;
  pricing_unit: PricingUnit | null; pricing_notes: string | null;
  qualifications: string[]; portfolio: PortfolioItem[]; typical_response_time: string | null;
  life_role: string | null; social_links: SocialLinks;
  verification_status: 'unverified' | 'pending' | 'verified';
  is_verified: boolean; verified_at: string | null; created_at: string;
}
export interface ProfessionalReference {
  id: string; professional_id: string; applicant_id: string; referee_id: string;
  status: ReferenceStatus; note: string | null; created_at: string; responded_at: string | null;
}
export interface ProfessionalApplicationInput {
  name: string; category: ProfessionalCategory; bio: string | null; location: string | null;
  website: string | null; contact_email: string | null; contact_phone: string | null;
  experience: string | null; availability: string | null; avatar_url: string | null;
  years_experience: number | null; licence_number: string | null; licence_issuer: string | null;
  service_area: string | null; photo_id_path: string | null; insurance_doc_path: string | null;
  qualification_doc_path: string | null; conduct_accepted: boolean;
  price_min: number | null; price_max: number | null; currency: PriceCurrency;
  pricing_unit: PricingUnit | null;   pricing_notes: string | null;
  referee_ids: string[]; submit: boolean;
  social_links?: SocialLinks;
}
export interface ProfessionalRecommendation {
  id: string; recommender_id: string; professional_id: string; note: string | null;
  visibility: RecommendationVisibility; status: RecommendationStatus; created_at: string;
}
export interface PersonalTrust {
  id: string; user_id: string; professional_id: string;
  source_introduction_id: string | null; created_at: string;
}
export interface IntroductionRequest {
  id: string; requester_id: string; intermediary_id: string; professional_id: string;
  message: string | null; status: IntroductionStatus; created_at: string; responded_at: string | null;
}
export interface Conversation { id: string; introduction_id: string | null; created_at: string; }
export interface ConversationMember { conversation_id: string; user_id: string; }
export interface Message { id: string; conversation_id: string; sender_id: string; body: string; created_at: string; }
export interface Invitation {
  id: string; inviter_id: string; invite_token_hash: string; invite_token_plain?: string;
  recipient_email: string | null; status: InvitationStatus; expires_at: string; created_at: string;
}
export interface AppNotification {
  id: string; recipient_id: string; type: NotificationType; title: string; body: string;
  reference_id: string | null; read_at: string | null; created_at: string;
}
export interface JobMedia {
  id: string; professional_id: string; service_request_id: string | null; review_id: string | null;
  uploaded_by: string; kind: JobMediaKind; template: JobMediaTemplate; title: string;
  location_area: string | null; job_date: string | null; summary_text: string | null;
  media_path: string | null; before_path: string | null; duration_seconds: number | null;
  consent_status: MediaConsent; created_at: string;
}
export interface ServiceRequest {
  id: string; professional_id: string; member_id: string; service_needed: string;
  preferred_dates: string; location: string; budget: number | null; notes: string | null;
  status: ServiceRequestStatus; proposed_time: string | null; created_at: string; updated_at: string;
}
export interface ProfessionalReview {
  id: string; professional_id: string; author_id: string; rating: number; body: string;
  owner_reply: string | null; replied_at: string | null; created_at: string;
}
export type LifeTeamRank = 1 | 2 | 3;
export interface LifeTeamSlot {
  id: string; owner_id: string; profession: string; custom: boolean; created_at: string;
}
export interface LifeTeamPick {
  id: string; slot_id: string; professional_id: string; rank: LifeTeamRank; created_at: string;
}
export interface LifeTeamAsk {
  id: string; slot_id: string; asker_id: string; profession: string; status: 'open' | 'closed'; created_at: string;
}
export interface LifeTeamReply {
  id: string; ask_id: string; replier_id: string; professional_id: string; note: string | null; created_at: string;
}
export type NominationStatus = 'invited' | 'claimed' | 'applied' | 'approved' | 'declined' | 'expired' | 'cancelled';
export interface Nomination {
  id: string;
  nominator_id: string;
  name: string;
  category: ProfessionalCategory;
  business_name: string | null;
  town: string | null;
  slot_id: string | null;
  trust_note: string;
  status: NominationStatus;
  invite_token_hash: string;
  invite_token_plain?: string;
  email: string | null;
  phone: string | null;
  claimed_by: string | null;
  professional_id: string | null;
  expires_at: string;
  created_at: string;
  claimed_at: string | null;
}
export interface NominationInput {
  name: string;
  category: ProfessionalCategory;
  email: string;
  phone: string;
  business_name: string;
  town: string;
  slot_id: string | null;
  trust_note: string;
  consent: boolean;
}
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  requests: true, introductions: true, references: true, applications: true, reports: true,
};
export const DEFAULT_PRIVACY: PrivacySettings = {
  profileVisibility: 'connections', showNameOnRecommendations: true,
  acceptIntroductions: true, showProfessionalRelationships: 'connections',
};
export const PROFESSIONAL_CATEGORIES: ProfessionalCategory[] = [
  'Personal Training and Fitness','Health and Wellbeing','Accountants and Financial Advisers',
  'Lawyers','Electricians and Plumbers','Home Maintenance','Cleaners and Gardeners',
  'Hairdressers and Beauty','Mechanics and Automotive','Childcare and Family Services',
  'Pet Care','Technology Support','Other Services',
];
