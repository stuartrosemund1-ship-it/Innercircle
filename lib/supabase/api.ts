import * as Linking from 'expo-linking';
import { supabase, requireSupabase } from '@/lib/supabase/client';
import { clearPasswordRecovery } from '@/lib/supabase/linking';
import { applicationIssues, isApprovedProfessional } from '@/lib/application';
import {
  DEFAULT_NOTIFICATION_PREFERENCES, DEFAULT_PRIVACY, type AppNotification, type Connection, type Conversation, type ConversationMember,
  type IntroductionRequest, type Invitation, type JobMedia, type LifeTeamAsk, type LifeTeamPick, type LifeTeamRank, type LifeTeamReply, type LifeTeamSlot, type Message, type NotificationType, type PersonalTrust,
  type PriceCurrency, type PricingUnit, type PrivacySettings, type Professional, type ProfessionalApplicationInput,
  type Nomination, type NominationInput, type ProfessionalRecommendation, type ProfessionalReference, type ProfessionalReview, type Profile, type Report, type ReportReason, type ReportTargetType, type ServiceRequest,
} from '@/types';
import { nominatedApplicationIssues } from '@/lib/application';
import { deliverExternalNotification } from '@/lib/engagement';
import { LIFE_TEAM_ROLES } from '@/lib/lifeTeam';
import { normalizeSocialLinks, type SocialLinks } from '@/lib/socialLinks';

const PROFILE_COLUMNS = 'id, email, full_name, avatar_url, bio, city, interests, privacy, notification_preferences, onboarding_completed, is_admin, terms_accepted_at, created_at';
const PROFESSIONAL_COLUMNS = 'id, owner_user_id, created_by, name, category, bio, location, experience, availability, avatar_url, years_experience, licence_number, licence_issuer, service_area, photo_id_path, insurance_doc_path, qualification_doc_path, conduct_accepted_at, application_status, application_rejection_reason, application_submitted_at, application_reviewed_at, price_min, price_max, currency, pricing_unit, pricing_notes, qualifications, portfolio, typical_response_time, life_role, social_links, verification_status, is_verified, verified_at, created_at';
const REFERENCE_COLUMNS = 'id, professional_id, applicant_id, referee_id, status, note, created_at, responded_at';
const REPORT_COLUMNS = 'id, reporter_id, target_type, target_profile_id, target_professional_id, target_media_id, reason, details, status, resolution_note, created_at, resolved_at, resolved_by';
const CONTACT_COLUMNS = 'professional_id, contact_email, contact_phone, website';

export interface AppSnapshot {
  profiles: Profile[];
  connections: Connection[];
  professionals: Professional[];
  references: ProfessionalReference[];
  recommendations: ProfessionalRecommendation[];
  personalTrusts: PersonalTrust[];
  introductions: IntroductionRequest[];
  conversations: Conversation[];
  conversationMembers: ConversationMember[];
  messages: Message[];
  invitations: Invitation[];
  notifications: AppNotification[];
  reports: Report[];
  serviceRequests: ServiceRequest[];
  reviews: ProfessionalReview[];
  lifeTeamSlots: LifeTeamSlot[];
  lifeTeamPicks: LifeTeamPick[];
  lifeTeamAsks: LifeTeamAsk[];
  lifeTeamReplies: LifeTeamReply[];
  jobMedia: JobMedia[];
  nominations: Nomination[];
}

const listeners = new Set<() => void>();

export function subscribeSupabase(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function emit() { listeners.forEach((listener) => listener()); }

if (supabase) {
  supabase.auth.onAuthStateChange(() => emit());
  supabase
    .channel('lifecircle-changes')
    .on('postgres_changes', { event: '*', schema: 'public' }, () => emit())
    .subscribe();
}

function db() { return requireSupabase(); }

function fail(error: { message: string; code?: string } | null, fallback?: string): void {
  if (!error) return;
  if (error.code === '23505') throw new Error(fallback ?? 'That record already exists.');
  throw new Error(error.message);
}

async function sessionUserId(): Promise<string> {
  const { data, error } = await db().auth.getSession();
  fail(error);
  const id = data.session?.user.id;
  if (!id) throw new Error('Not authenticated');
  return id;
}

async function assertSelf(userId: string): Promise<string> {
  const id = await sessionUserId();
  if (id !== userId) throw new Error('Not authorized');
  return id;
}

function mapProfile(row: Profile): Profile {
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    avatar_url: row.avatar_url ?? null,
    bio: row.bio ?? null,
    city: row.city ?? null,
    interests: row.interests ?? [],
    privacy: { ...DEFAULT_PRIVACY, ...(row.privacy ?? {}) } as PrivacySettings,
    onboarding_completed: Boolean(row.onboarding_completed),
    notification_preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES, ...(row.notification_preferences ?? {}) },
    is_admin: Boolean(row.is_admin),
    terms_accepted_at: row.terms_accepted_at ?? null,
    created_at: row.created_at,
  };
}

type ContactRow = { professional_id: string; contact_email: string | null; contact_phone: string | null; website: string | null };

function asNumber(value: number | string | null | undefined): number | null {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function mapProfessional(row: Omit<Professional, 'website' | 'contact_email' | 'contact_phone'> & { price_min?: number | string | null; price_max?: number | string | null; years_experience?: number | string | null }, contact?: ContactRow | null): Professional {
  return {
    ...row,
    owner_user_id: row.owner_user_id ?? null,
    created_by: row.created_by ?? '',
    years_experience: asNumber(row.years_experience),
    licence_number: row.licence_number ?? null,
    licence_issuer: row.licence_issuer ?? null,
    service_area: row.service_area ?? null,
    photo_id_path: row.photo_id_path ?? null,
    insurance_doc_path: row.insurance_doc_path ?? null,
    qualification_doc_path: row.qualification_doc_path ?? null,
    conduct_accepted_at: row.conduct_accepted_at ?? null,
    application_status: row.application_status ?? 'draft',
    application_rejection_reason: row.application_rejection_reason ?? null,
    application_submitted_at: row.application_submitted_at ?? null,
    application_reviewed_at: row.application_reviewed_at ?? null,
    price_min: asNumber(row.price_min),
    price_max: asNumber(row.price_max),
    currency: (row.currency ?? 'GBP') as PriceCurrency,
    pricing_unit: (row.pricing_unit ?? null) as PricingUnit | null,
    pricing_notes: row.pricing_notes ?? null,
    qualifications: row.qualifications ?? [],
    portfolio: Array.isArray(row.portfolio) ? row.portfolio : [],
    typical_response_time: row.typical_response_time ?? null,
    life_role: row.life_role ?? null,
    social_links: (row.social_links ?? {}) as SocialLinks,
    is_verified: Boolean(row.is_verified),
    verified_at: row.verified_at ?? null,
    bio: row.bio ?? null,
    location: row.location ?? null,
    experience: row.experience ?? null,
    availability: row.availability ?? null,
    avatar_url: row.avatar_url ?? null,
    website: contact?.website ?? null,
    contact_email: contact?.contact_email ?? null,
    contact_phone: contact?.contact_phone ?? null,
  };
}

async function loadProfessionals(): Promise<Professional[]> {
  const [{ data: rows, error }, { data: contacts, error: contactError }] = await Promise.all([
    db().from('professionals').select(PROFESSIONAL_COLUMNS),
    db().from('professional_contacts').select(CONTACT_COLUMNS),
  ]);
  fail(error);
  fail(contactError);
  const byId = new Map((contacts as ContactRow[] | null ?? []).map((contact) => [contact.professional_id, contact]));
  return ((rows ?? []) as Omit<Professional, 'website' | 'contact_email' | 'contact_phone'>[]).map((row) => mapProfessional(row, byId.get(row.id)));
}

async function notify(recipientId: string, type: NotificationType, title: string, body: string, referenceId: string | null) {
  const { error } = await db().rpc('create_notification', {
    p_recipient_id: recipientId,
    p_type: type,
    p_title: title,
    p_body: body,
    p_reference_id: referenceId,
  });
  fail(error);
}

async function profileName(userId: string): Promise<string> {
  const profile = await getProfile(userId);
  return profile?.full_name ?? 'Someone';
}

async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await db().from('profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle();
  fail(error);
  return data ? mapProfile(data as Profile) : null;
}

async function loadSnapshot(): Promise<AppSnapshot> {
  const [
    profiles, connections, professionals, references, recommendations, personalTrusts, introductions,
    conversations, conversationMembers, messages, invitations, notifications, reports, serviceRequests, reviews,
    lifeTeamSlots, lifeTeamPicks, lifeTeamAsks, lifeTeamReplies, jobMedia,
  ] = await Promise.all([
    db().from('profiles').select(PROFILE_COLUMNS),
    db().from('connections').select('id, requester_id, recipient_id, status, created_at, updated_at'),
    loadProfessionals().then((rows) => ({ data: rows, error: null })),
    db().from('professional_references').select(REFERENCE_COLUMNS),
    db().from('recommendations').select('id, recommender_id, professional_id, note, visibility, status, created_at'),
    db().from('personal_trusts').select('id, user_id, professional_id, source_introduction_id, created_at'),
    db().from('introductions').select('id, requester_id, intermediary_id, professional_id, message, status, created_at, responded_at'),
    db().from('conversations').select('id, introduction_id, created_at'),
    db().from('conversation_members').select('conversation_id, user_id'),
    db().from('messages').select('id, conversation_id, sender_id, body, created_at').order('created_at', { ascending: true }),
    db().from('invitations').select('id, inviter_id, recipient_email, status, expires_at, created_at'),
    db().from('notifications').select('id, recipient_id, type, title, body, reference_id, read_at, created_at').order('created_at', { ascending: false }),
    db().from('reports').select(REPORT_COLUMNS).order('created_at', { ascending: false }),
    db().from('service_requests').select('id, professional_id, member_id, service_needed, preferred_dates, location, budget, notes, status, proposed_time, created_at, updated_at'),
    db().from('professional_reviews').select('id, professional_id, author_id, rating, body, owner_reply, replied_at, created_at'),
    db().from('life_team_slots').select('id, owner_id, profession, custom, created_at'),
    db().from('life_team_picks').select('id, slot_id, professional_id, rank, created_at'),
    db().from('life_team_asks').select('id, slot_id, asker_id, profession, status, created_at'),
    db().from('life_team_replies').select('id, ask_id, replier_id, professional_id, note, created_at'),
    db().from('job_media').select('id, professional_id, service_request_id, review_id, uploaded_by, kind, template, title, location_area, job_date, summary_text, media_path, before_path, duration_seconds, consent_status, created_at'),
  ]);
  for (const result of [profiles, connections, references, recommendations, personalTrusts, introductions, conversations, conversationMembers, messages, invitations, notifications, reports, serviceRequests, reviews, lifeTeamSlots, lifeTeamPicks, lifeTeamAsks, lifeTeamReplies, jobMedia]) {
    fail(result.error);
  }
  return {
    profiles: ((profiles.data ?? []) as Profile[]).map(mapProfile),
    connections: (connections.data ?? []) as Connection[],
    professionals: professionals.data,
    references: (references.data ?? []) as ProfessionalReference[],
    recommendations: (recommendations.data ?? []) as ProfessionalRecommendation[],
    personalTrusts: (personalTrusts.data ?? []) as PersonalTrust[],
    introductions: (introductions.data ?? []) as IntroductionRequest[],
    conversations: (conversations.data ?? []) as Conversation[],
    conversationMembers: (conversationMembers.data ?? []) as ConversationMember[],
    messages: (messages.data ?? []) as Message[],
    invitations: (invitations.data ?? []) as Invitation[],
    notifications: (notifications.data ?? []) as AppNotification[],
    reports: (reports.data ?? []) as Report[],
    serviceRequests: (serviceRequests.data ?? []) as ServiceRequest[],
    reviews: (reviews.data ?? []) as ProfessionalReview[],
    lifeTeamSlots: (lifeTeamSlots.data ?? []) as LifeTeamSlot[],
    lifeTeamPicks: (lifeTeamPicks.data ?? []) as LifeTeamPick[],
    lifeTeamAsks: (lifeTeamAsks.data ?? []) as LifeTeamAsk[],
    lifeTeamReplies: (lifeTeamReplies.data ?? []) as LifeTeamReply[],
    jobMedia: (jobMedia.data ?? []) as JobMedia[],
    nominations: await loadNominations(),
  };
}

async function loadNominations(): Promise<Nomination[]> {
  const { data, error } = await db().from('nominations').select('id, nominator_id, name, category, business_name, town, slot_id, trust_note, status, invite_token_hash, email, phone, claimed_by, professional_id, expires_at, created_at, claimed_at');
  if (error) return [];
  return (data ?? []) as Nomination[];
}

function acceptedIds(connections: Connection[], userId: string): Set<string> {
  const ids = new Set<string>();
  for (const connection of connections) {
    if (connection.status !== 'accepted') continue;
    if (connection.requester_id === userId) ids.add(connection.recipient_id);
    if (connection.recipient_id === userId) ids.add(connection.requester_id);
  }
  return ids;
}

export const supabaseApi = {
  async getState() { return loadSnapshot(); },
  async getSession() {
    const { data, error } = await db().auth.getSession();
    fail(error);
    if (!data.session?.user) return { user: null };
    return { user: await getProfile(data.session.user.id) };
  },
  async signUp(email: string, password: string, fullName: string) {
    const { data, error } = await db().auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim() || 'New member', terms_accepted_at: new Date().toISOString() } },
    });
    fail(error);
    if (!data.session || !data.user) {
      throw new Error('Check your email to confirm your account, then sign in.');
    }
    const profile = await getProfile(data.user.id);
    if (!profile) throw new Error('Your profile was not created. Apply the LifeCircle database migration and try again.');
    return profile;
  },
  async signIn(email: string, password: string) {
    const { data, error } = await db().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    fail(error);
    if (!data.user) throw new Error('Invalid email or password.');
    const profile = await getProfile(data.user.id);
    if (!profile) throw new Error('Profile not found.');
    return profile;
  },
  async signOut() {
    clearPasswordRecovery();
    const { error } = await db().auth.signOut();
    fail(error);
  },
  async resetPassword(email: string) {
    const { error } = await db().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: Linking.createURL('reset-password'),
    });
    fail(error);
  },
  async updateProfile(userId: string, patch: Partial<Profile>) {
    await assertSelf(userId);
    const next: Record<string, unknown> = {};
    if (patch.full_name !== undefined) next.full_name = patch.full_name;
    if (patch.avatar_url !== undefined) next.avatar_url = patch.avatar_url;
    if (patch.bio !== undefined) next.bio = patch.bio;
    if (patch.city !== undefined) next.city = patch.city;
    if (patch.interests !== undefined) next.interests = patch.interests;
    if (patch.privacy !== undefined) next.privacy = patch.privacy;
    if (patch.onboarding_completed !== undefined) next.onboarding_completed = patch.onboarding_completed;
    if (patch.terms_accepted_at !== undefined) next.terms_accepted_at = patch.terms_accepted_at;
    if (patch.notification_preferences !== undefined) next.notification_preferences = patch.notification_preferences;
    const { data, error } = await db().from('profiles').update(next).eq('id', userId).select(PROFILE_COLUMNS).single();
    fail(error);
    emit();
    return mapProfile(data as Profile);
  },
  async updatePrivacy(userId: string, privacy: PrivacySettings) {
    return this.updateProfile(userId, { privacy });
  },
  async getProfile(userId: string) { return getProfile(userId); },
  async findProfileByEmail(email: string) {
    await sessionUserId();
    const { data, error } = await db().rpc('lookup_profile_by_email', { target_email: email.trim().toLowerCase() });
    fail(error);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return null;
    return mapProfile({
      id: row.id,
      email: row.email,
      full_name: row.full_name,
      avatar_url: row.avatar_url ?? null,
      bio: null,
      city: null,
      interests: [],
      privacy: { ...DEFAULT_PRIVACY },
      onboarding_completed: false,
      is_admin: false,
      notification_preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
      terms_accepted_at: null,
      created_at: new Date(0).toISOString(),
    });
  },
  async listConnections(userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('connections').select('id, requester_id, recipient_id, status, created_at, updated_at');
    fail(error);
    return (data ?? []) as Connection[];
  },
  async requestConnection(requesterId: string, recipientId: string) {
    await assertSelf(requesterId);
    if (requesterId === recipientId) throw new Error('Cannot connect to yourself.');
    const { data: existingRows, error: existingError } = await db().from('connections').select('id, requester_id, recipient_id, status, created_at, updated_at');
    fail(existingError);
    const existing = ((existingRows ?? []) as Connection[]).find((connection) => (
      (connection.requester_id === requesterId && connection.recipient_id === recipientId)
      || (connection.requester_id === recipientId && connection.recipient_id === requesterId)
    ));
    if (existing?.status === 'blocked') throw new Error('Unable to connect.');
    if (existing?.status === 'accepted') throw new Error('Already connected.');
    if (existing?.status === 'pending') throw new Error('Connection already pending.');
    let connection = existing ?? null;
    if (existing?.status === 'declined' && existing.requester_id === requesterId) {
      const { data, error } = await db().from('connections').update({ status: 'pending' }).eq('id', existing.id).select('id, requester_id, recipient_id, status, created_at, updated_at').single();
      fail(error);
      connection = data as Connection;
    } else if (!existing) {
      const { data, error } = await db().from('connections').insert({ requester_id: requesterId, recipient_id: recipientId, status: 'pending' }).select('id, requester_id, recipient_id, status, created_at, updated_at').single();
      fail(error, 'Connection already pending.');
      connection = data as Connection;
    } else {
      throw new Error('Connection already declined.');
    }
    const name = await profileName(requesterId);
    await notify(recipientId, 'connection_request', 'New connection request', `${name} wants to join your circle.`, connection.id);
    emit();
    return connection;
  },
  async respondConnection(connectionId: string, userId: string, accept: boolean) {
    await assertSelf(userId);
    const existing = await db().from('connections').select('id, recipient_id, status').eq('id', connectionId).maybeSingle();
    fail(existing.error);
    if (!existing.data || existing.data.recipient_id !== userId) throw new Error('Not authorized');
    if (existing.data.status !== 'pending') throw new Error('Request is no longer pending');
    const { data, error } = await db().from('connections').update({ status: accept ? 'accepted' : 'declined' }).eq('id', connectionId).select('id, requester_id, recipient_id, status, created_at, updated_at').single();
    fail(error);
    const connection = data as Connection;
    if (accept) {
      const name = await profileName(userId);
      await notify(connection.requester_id, 'connection_accepted', 'Connection accepted', `${name} accepted your connection.`, connection.id);
    }
    emit();
    return connection;
  },
  async removeConnection(connectionId: string, userId: string) {
    await assertSelf(userId);
    const { error } = await db().from('connections').delete().eq('id', connectionId);
    fail(error);
    emit();
  },
  async blockUser(blockerId: string, otherId: string) {
    await assertSelf(blockerId);
    const { data: rows, error: listError } = await db().from('connections').select('id, requester_id, recipient_id, status, created_at, updated_at');
    fail(listError);
    const existing = ((rows ?? []) as Connection[]).find((connection) => (
      (connection.requester_id === blockerId && connection.recipient_id === otherId)
      || (connection.requester_id === otherId && connection.recipient_id === blockerId)
    ));
    if (!existing) {
      const { data, error } = await db().from('connections').insert({ requester_id: blockerId, recipient_id: otherId, status: 'blocked' }).select('id, requester_id, recipient_id, status, created_at, updated_at').single();
      fail(error);
      emit();
      return data as Connection;
    }
    const { data, error } = await db().from('connections').update({ status: 'blocked' }).eq('id', existing.id).select('id, requester_id, recipient_id, status, created_at, updated_at').single();
    fail(error);
    emit();
    return data as Connection;
  },
  async submitProfessionalApplication(userId: string, input: ProfessionalApplicationInput) {
    await assertSelf(userId);
    const refereeIds = [...new Set(input.referee_ids)];
    const nominations = await loadNominations();
    const claimed = nominations.find((item) => item.claimed_by === userId && item.status === 'claimed');
    if (input.submit) {
      const issues = nominatedApplicationIssues({ ...input, referee_ids: refereeIds }, Boolean(claimed));
      if (issues.length) throw new Error(issues[0]);
    }
    if (refereeIds.length > 2) throw new Error('Choose at most 2 references.');
    if (refereeIds.includes(userId)) throw new Error('You cannot vouch for your own application.');
    const conductAt = input.conduct_accepted ? new Date().toISOString() : null;
    const { data: row, error } = await db().from('professionals').insert({
      owner_user_id: userId,
      created_by: userId,
      name: input.name.trim(),
      category: input.category,
      bio: input.bio,
      location: input.location,
      experience: input.experience,
      availability: input.availability,
      avatar_url: input.avatar_url,
      years_experience: input.years_experience,
      licence_number: input.licence_number?.trim() || null,
      licence_issuer: input.licence_issuer?.trim() || null,
      service_area: input.service_area?.trim() || null,
      photo_id_path: input.photo_id_path,
      insurance_doc_path: input.insurance_doc_path,
      qualification_doc_path: input.qualification_doc_path,
      conduct_accepted_at: conductAt,
      application_status: 'draft',
      price_min: input.price_min,
      price_max: input.price_max,
      currency: input.currency,
      pricing_unit: input.pricing_unit,
      pricing_notes: input.pricing_notes?.trim() || null,
      social_links: normalizeSocialLinks(input.social_links ?? {}),
      verification_status: 'unverified',
    }).select(PROFESSIONAL_COLUMNS).single();
    fail(error);
    if (!row) throw new Error('Could not save application');
    if (input.contact_email || input.contact_phone || input.website) {
      const inserted = await db().from('professional_contacts').insert({
        professional_id: row.id,
        contact_email: input.contact_email,
        contact_phone: input.contact_phone,
        website: input.website,
      });
      fail(inserted.error);
    }
    const applicantName = await profileName(userId);
    for (const refereeId of refereeIds) {
      const { data: reference, error: referenceError } = await db().from('professional_references').insert({
        professional_id: row.id,
        applicant_id: userId,
        referee_id: refereeId,
        status: 'requested',
      }).select(REFERENCE_COLUMNS).single();
      fail(referenceError);
      if (reference) {
        await notify(refereeId, 'reference_request', 'Reference requested', `${applicantName} asked you to vouch for ${input.name.trim()}.`, reference.id);
      }
    }
    let saved = row;
    if (claimed) {
      const attached = await db().rpc('attach_nomination', { p_professional_id: row.id });
      fail(attached.error);
    }
    if (input.submit) {
      const updated = await db().from('professionals').update({ application_status: 'pending' }).eq('id', row.id).select(PROFESSIONAL_COLUMNS).single();
      fail(updated.error);
      if (!updated.data) throw new Error('Could not submit application');
      saved = updated.data;
    }
    emit();
    const contacts = await db().from('professional_contacts').select(CONTACT_COLUMNS).eq('professional_id', saved.id).maybeSingle();
    fail(contacts.error);
    return mapProfessional(saved as Omit<Professional, 'website' | 'contact_email' | 'contact_phone'>, contacts.data as ContactRow | null);
  },
  async finalizeProfessionalApplication(userId: string, professionalId: string) {
    await assertSelf(userId);
    const nominations = await loadNominations();
    if (nominations.some((item) => item.claimed_by === userId && item.status === 'claimed')) {
      const attached = await db().rpc('attach_nomination', { p_professional_id: professionalId });
      fail(attached.error);
    }
    const { data, error } = await db().from('professionals').update({ application_status: 'pending' }).eq('id', professionalId).select(PROFESSIONAL_COLUMNS).single();
    fail(error);
    if (!data) throw new Error('Could not submit application');
    emit();
    const contacts = await db().from('professional_contacts').select(CONTACT_COLUMNS).eq('professional_id', professionalId).maybeSingle();
    fail(contacts.error);
    return mapProfessional(data as Omit<Professional, 'website' | 'contact_email' | 'contact_phone'>, contacts.data as ContactRow | null);
  },
  async respondProfessionalReference(referenceId: string, userId: string, confirm: boolean) {
    await assertSelf(userId);
    const { data, error } = await db().from('professional_references').update({
      status: confirm ? 'confirmed' : 'declined',
    }).eq('id', referenceId).select(REFERENCE_COLUMNS).single();
    fail(error);
    const reference = data as ProfessionalReference;
    const name = await profileName(userId);
    const professional = await db().from('professionals').select('name').eq('id', reference.professional_id).maybeSingle();
    await notify(reference.applicant_id, 'reference_request', confirm ? 'Reference confirmed' : 'Reference declined', `${name} ${confirm ? 'vouched for' : 'declined to vouch for'} ${professional.data?.name ?? 'your application'}.`, reference.id);
    emit();
    return reference;
  },
  async recommendProfessional(recommenderId: string, professionalId: string, note: string | null, visibility: ProfessionalRecommendation['visibility']) {
    await assertSelf(recommenderId);
    const existing = await db().from('professionals').select('application_status').eq('id', professionalId).maybeSingle();
    fail(existing.error);
    if (!existing.data || !isApprovedProfessional(existing.data as Professional)) throw new Error('Only approved professionals can be recommended.');
    const { data, error } = await db().from('recommendations').insert({
      recommender_id: recommenderId,
      professional_id: professionalId,
      note,
      visibility,
      status: 'active',
    }).select('id, recommender_id, professional_id, note, visibility, status, created_at').single();
    fail(error, 'You already recommend this professional.');
    const recommendation = data as ProfessionalRecommendation;
    if (visibility === 'connections' || visibility === 'circle') {
      const snapshot = await loadSnapshot();
      const name = snapshot.profiles.find((profile) => profile.id === recommenderId)?.full_name ?? 'A connection';
      const professional = snapshot.professionals.find((item) => item.id === professionalId);
      for (const recipientId of acceptedIds(snapshot.connections, recommenderId)) {
        await notify(recipientId, 'recommendation_shared', 'New recommendation in your network', `${name} shared ${professional?.name ?? 'a professional'} with you.`, recommendation.id);
      }
    }
    emit();
    return recommendation;
  },
  async withdrawRecommendation(recommendationId: string, userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('recommendations').update({ status: 'withdrawn' }).eq('id', recommendationId).select('id, recommender_id, professional_id, note, visibility, status, created_at').single();
    fail(error);
    emit();
    return data as ProfessionalRecommendation;
  },
  async getVisibleRecommendations(userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('recommendations').select('id, recommender_id, professional_id, note, visibility, status, created_at');
    fail(error);
    return ((data ?? []) as ProfessionalRecommendation[]).filter((recommendation) => recommendation.status === 'active');
  },
  async addPersonalTrust(userId: string, professionalId: string, sourceIntroductionId: string | null = null) {
    await assertSelf(userId);
    const { data, error } = await db().from('personal_trusts').insert({
      user_id: userId,
      professional_id: professionalId,
      source_introduction_id: sourceIntroductionId,
    }).select('id, user_id, professional_id, source_introduction_id, created_at').single();
    if (error?.code === '23505') {
      const existing = await db().from('personal_trusts').select('id, user_id, professional_id, source_introduction_id, created_at').eq('professional_id', professionalId).maybeSingle();
      fail(existing.error);
      return existing.data as PersonalTrust;
    }
    fail(error);
    emit();
    return data as PersonalTrust;
  },
  async removePersonalTrust(userId: string, professionalId: string) {
    await assertSelf(userId);
    const { error } = await db().from('personal_trusts').delete().eq('user_id', userId).eq('professional_id', professionalId);
    fail(error);
    emit();
  },
  async requestIntroduction(requesterId: string, intermediaryId: string, professionalId: string, message: string | null) {
    await assertSelf(requesterId);
    const existing = await db().from('professionals').select('application_status').eq('id', professionalId).maybeSingle();
    fail(existing.error);
    if (!existing.data || !isApprovedProfessional(existing.data as Professional)) throw new Error('Introductions are available once a professional is approved.');
    const { data, error } = await db().from('introductions').insert({
      requester_id: requesterId,
      intermediary_id: intermediaryId,
      professional_id: professionalId,
      message: message?.trim() || null,
      status: 'pending',
    }).select('id, requester_id, intermediary_id, professional_id, message, status, created_at, responded_at').single();
    fail(error);
    const intro = data as IntroductionRequest;
    const snapshot = await loadSnapshot();
    const requester = snapshot.profiles.find((profile) => profile.id === requesterId)?.full_name ?? 'Someone';
    const professional = snapshot.professionals.find((item) => item.id === professionalId)?.name ?? 'a professional';
    await notify(intermediaryId, 'introduction_request', 'Introduction request', `${requester} asked for an introduction to ${professional}.`, intro.id);
    emit();
    return intro;
  },
  async respondIntroduction(introductionId: string, intermediaryId: string, accept: boolean) {
    await assertSelf(intermediaryId);
    const { data, error } = await db().rpc('respond_introduction', { p_id: introductionId, p_accept: accept });
    fail(error);
    emit();
    return data as IntroductionRequest;
  },
  async listIntroductions(userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('introductions').select('id, requester_id, intermediary_id, professional_id, message, status, created_at, responded_at');
    fail(error);
    return (data ?? []) as IntroductionRequest[];
  },
  async createInvitation(inviterId: string, recipientEmail: string | null) {
    await assertSelf(inviterId);
    const { data, error } = await db().rpc('create_invitation', { p_recipient_email: recipientEmail });
    fail(error);
    emit();
    const row = data as Omit<Invitation, 'invite_token_hash'>;
    return { ...row, invite_token_hash: '' };
  },
  async acceptInvitation(token: string, userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().rpc('accept_invitation', { token });
    fail(error);
    emit();
    const row = data as Invitation;
    return { ...row, invite_token_hash: '', invite_token_plain: undefined };
  },
  async listNotifications(userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('notifications').select('id, recipient_id, type, title, body, reference_id, read_at, created_at').order('created_at', { ascending: false });
    fail(error);
    return (data ?? []) as AppNotification[];
  },
  async markNotificationRead(notificationId: string, userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('notifications').update({ read_at: new Date().toISOString() }).eq('id', notificationId).select('id, recipient_id, type, title, body, reference_id, read_at, created_at').single();
    fail(error);
    emit();
    return data as AppNotification;
  },
  async markAllNotificationsRead(userId: string) {
    await assertSelf(userId);
    const { error } = await db().from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
    fail(error);
    emit();
  },
  async listConversations(userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('conversations').select('id, introduction_id, created_at');
    fail(error);
    return (data ?? []) as Conversation[];
  },
  async getMessages(conversationId: string, userId: string) {
    await assertSelf(userId);
    const { data: members, error: memberError } = await db().from('conversation_members').select('user_id').eq('conversation_id', conversationId).eq('user_id', userId);
    fail(memberError);
    if (!members?.length) throw new Error('Not authorized to view this conversation');
    const { data, error } = await db().from('messages').select('id, conversation_id, sender_id, body, created_at').eq('conversation_id', conversationId).order('created_at', { ascending: true });
    fail(error);
    return (data ?? []) as Message[];
  },
  async sendMessage(conversationId: string, senderId: string, body: string) {
    await assertSelf(senderId);
    const trimmed = body.trim();
    if (!trimmed) throw new Error('Message is empty');
    const { data: members, error: memberError } = await db().from('conversation_members').select('user_id').eq('conversation_id', conversationId);
    fail(memberError);
    if (!(members ?? []).some((member) => member.user_id === senderId)) throw new Error('Not authorized');
    const { data, error } = await db().from('messages').insert({ conversation_id: conversationId, sender_id: senderId, body: trimmed }).select('id, conversation_id, sender_id, body, created_at').single();
    fail(error);
    const name = await profileName(senderId);
    for (const member of members ?? []) {
      if (member.user_id === senderId) continue;
      await notify(member.user_id, 'message', 'New message', `${name}: ${trimmed.slice(0, 80)}`, conversationId);
    }
    emit();
    return data as Message;
  },
  async search(userId: string, query: string, category?: string) {
    await assertSelf(userId);
    const state = await loadSnapshot();
    const q = query.trim().toLowerCase();
    const circle = acceptedIds(state.connections, userId);
    const visibleRecs = state.recommendations.filter((recommendation) => recommendation.status === 'active' && (
      recommendation.recommender_id === userId
      || (recommendation.visibility !== 'private' && circle.has(recommendation.recommender_id))
    ));
    const recommendedProIds = new Set(visibleRecs.map((recommendation) => recommendation.professional_id));
    const people = state.profiles.filter((profile) => {
      if (profile.id === userId || !circle.has(profile.id)) return false;
      if (!q) return true;
      return profile.full_name.toLowerCase().includes(q) || (profile.city ?? '').toLowerCase().includes(q);
    });
    const networkProfessionals = state.professionals.filter((professional) => {
      if (!isApprovedProfessional(professional)) return false;
      if (!recommendedProIds.has(professional.id) && !state.personalTrusts.some((trust) => trust.user_id === userId && trust.professional_id === professional.id)) return false;
      if (category && professional.category !== category) return false;
      if (!q) return true;
      return professional.name.toLowerCase().includes(q) || professional.category.toLowerCase().includes(q) || (professional.location ?? '').toLowerCase().includes(q);
    });
    const generalProfessionals = state.professionals.filter((professional) => {
      if (!isApprovedProfessional(professional)) return false;
      if (recommendedProIds.has(professional.id)) return false;
      if (state.personalTrusts.some((trust) => trust.user_id === userId && trust.professional_id === professional.id)) return false;
      if (professional.created_by !== userId) return false;
      if (category && professional.category !== category) return false;
      if (!q) return true;
      return professional.name.toLowerCase().includes(q);
    });
    return { people, networkProfessionals, generalProfessionals };
  },
  async createServiceRequest(userId: string, input: { professionalId: string; serviceNeeded: string; preferredDates: string; location: string; budget: number | null; notes: string | null }) {
    await assertSelf(userId);
    const professional = await db().from('professionals').select('application_status, name, owner_user_id, created_by').eq('id', input.professionalId).maybeSingle();
    fail(professional.error);
    const row = professional.data as Pick<Professional, 'application_status' | 'name' | 'owner_user_id' | 'created_by'> | null;
    if (!row || row.application_status !== 'approved') throw new Error('You can only request a quote from an approved professional.');
    if (input.budget == null || input.budget < 0) throw new Error('Enter a budget.');
    const { data, error } = await db().from('service_requests').insert({
      professional_id: input.professionalId, member_id: userId, service_needed: input.serviceNeeded.trim(),
      preferred_dates: input.preferredDates.trim(), location: input.location.trim(), budget: input.budget,
      notes: input.notes?.trim() || null, status: 'pending',
    }).select('id, professional_id, member_id, service_needed, preferred_dates, location, budget, notes, status, proposed_time, created_at, updated_at').single();
    fail(error);
    if (!data) throw new Error('Could not send the request');
    const owner = row.owner_user_id ?? row.created_by;
    if (owner && owner !== userId) {
      const name = await profileName(userId);
      try { await notify(owner, 'service_request', 'New quote request', `${name} asked ${row.name} for a quote.`, data.id); } catch { deliverExternalNotification('service_request', owner); }
    }
    emit();
    return data as ServiceRequest;
  },
  async respondServiceRequest(userId: string, requestId: string, action: 'accepted' | 'declined' | 'proposed' | 'completed' | 'cancelled', proposedTime: string | null = null) {
    await assertSelf(userId);
    const patch: Record<string, unknown> = { status: action };
    if (action === 'proposed') patch.proposed_time = proposedTime?.trim() || null;
    const { data, error } = await db().from('service_requests').update(patch).eq('id', requestId).select('id, professional_id, member_id, service_needed, preferred_dates, location, budget, notes, status, proposed_time, created_at, updated_at').single();
    fail(error);
    emit();
    return data as ServiceRequest;
  },
  async createReview(userId: string, professionalId: string, rating: number, body: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('professional_reviews').insert({
      professional_id: professionalId, author_id: userId, rating, body: body.trim(),
    }).select('id, professional_id, author_id, rating, body, owner_reply, replied_at, created_at').single();
    fail(error);
    emit();
    return data as ProfessionalReview;
  },
  async replyToReview(userId: string, reviewId: string, reply: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('professional_reviews').update({ owner_reply: reply.trim() }).eq('id', reviewId).select('id, professional_id, author_id, rating, body, owner_reply, replied_at, created_at').single();
    fail(error);
    emit();
    return data as ProfessionalReview;
  },
  async ensureLifeTeam(userId: string) {
    await assertSelf(userId);
    const existing = await db().from('life_team_slots').select('id').eq('owner_id', userId);
    fail(existing.error);
    if ((existing.data ?? []).length > 0) return;
    const { error } = await db().from('life_team_slots').insert(LIFE_TEAM_ROLES.map((profession) => ({ owner_id: userId, profession, custom: false })));
    fail(error);
    emit();
  },
  async addLifeTeamSlot(userId: string, profession: string) {
    await assertSelf(userId);
    const { error } = await db().from('life_team_slots').insert({ owner_id: userId, profession: profession.trim(), custom: true });
    fail(error);
    emit();
  },
  async setLifeTeamPick(userId: string, slotId: string, professionalId: string, rank?: LifeTeamRank) {
    await assertSelf(userId);
    const current = await db().from('life_team_picks').select('rank').eq('slot_id', slotId);
    fail(current.error);
    const used = (current.data ?? []).map((row) => row.rank as number);
    const next = rank ?? (used.length === 0 ? 1 : Math.max(...used) + 1);
    const { error } = await db().from('life_team_picks').insert({ slot_id: slotId, professional_id: professionalId, rank: next });
    fail(error);
    emit();
  },
  async moveLifeTeamPick(userId: string, slotId: string, professionalId: string, direction: 'up' | 'down') {
    await assertSelf(userId);
    const current = await db().from('life_team_picks').select('id, professional_id, rank').eq('slot_id', slotId).order('rank');
    fail(current.error);
    const rows = current.data ?? [];
    const index = rows.findIndex((row) => row.professional_id === professionalId);
    const swapWith = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || swapWith < 0 || swapWith >= rows.length) return;
    const a = rows[index];
    const b = rows[swapWith];
    const removed = await db().from('life_team_picks').delete().in('id', [a.id, b.id]);
    fail(removed.error);
    const inserted = await db().from('life_team_picks').insert([
      { slot_id: slotId, professional_id: a.professional_id, rank: b.rank },
      { slot_id: slotId, professional_id: b.professional_id, rank: a.rank },
    ]);
    fail(inserted.error);
    emit();
  },
  async removeLifeTeamPick(userId: string, slotId: string, professionalId: string) {
    await assertSelf(userId);
    const { error } = await db().from('life_team_picks').delete().eq('slot_id', slotId).eq('professional_id', professionalId);
    fail(error);
    emit();
  },
  async askLifeTeam(userId: string, slotId: string) {
    await assertSelf(userId);
    const slot = await db().from('life_team_slots').select('profession').eq('id', slotId).maybeSingle();
    fail(slot.error);
    if (!slot.data) throw new Error('Slot not found');
    const { data, error } = await db().from('life_team_asks').insert({ slot_id: slotId, asker_id: userId, profession: slot.data.profession, status: 'open' }).select('id').single();
    fail(error);
    const name = await profileName(userId);
    const connections = await db().from('connections').select('requester_id, recipient_id, status');
    fail(connections.error);
    for (const connection of connections.data ?? []) {
      if (connection.status !== 'accepted') continue;
      if (connection.requester_id !== userId && connection.recipient_id !== userId) continue;
      const other = connection.requester_id === userId ? connection.recipient_id : connection.requester_id;
      try { await notify(other, 'life_team_ask', `Who's your ${String(slot.data.profession).toLowerCase()}?`, `${name} asked who you trust.`, data?.id ?? null); } catch { /* connection may not be notifiable */ }
    }
    emit();
  },
  async replyLifeTeamAsk(userId: string, askId: string, professionalId: string) {
    await assertSelf(userId);
    const { data, error } = await db().from('life_team_replies').insert({ ask_id: askId, replier_id: userId, professional_id: professionalId }).select('id').single();
    fail(error);
    const ask = await db().from('life_team_asks').select('asker_id, profession').eq('id', askId).maybeSingle();
    fail(ask.error);
    if (ask.data) {
      const name = await profileName(userId);
      try { await notify(ask.data.asker_id, 'life_team_reply', 'A Life Team suggestion', `${name} suggested someone for your ${ask.data.profession}.`, data?.id ?? null); } catch { /* asker notified in app when possible */ }
    }
    emit();
  },
  async updateSocialLinks(userId: string, professionalId: string, input: Parameters<typeof normalizeSocialLinks>[0]) {
    await assertSelf(userId);
    const { error } = await db().from('professionals').update({ social_links: normalizeSocialLinks(input) }).eq('id', professionalId);
    fail(error);
    emit();
  },
  async addJobMedia(userId: string, input: Omit<JobMedia, 'id' | 'uploaded_by' | 'consent_status' | 'created_at'>) {
    await assertSelf(userId);
    const { data, error } = await db().from('job_media').insert({ ...input, uploaded_by: userId }).select('id, professional_id, service_request_id, review_id, uploaded_by, kind, template, title, location_area, job_date, summary_text, media_path, before_path, duration_seconds, consent_status, created_at').single();
    fail(error);
    emit();
    return data as JobMedia;
  },
  async consentJobMedia(userId: string, mediaId: string, approve: boolean) {
    await assertSelf(userId);
    const { error } = await db().from('job_media').update({ consent_status: approve ? 'approved' : 'declined' }).eq('id', mediaId);
    fail(error);
    emit();
  },
  async adminRemoveJobMedia(userId: string, mediaId: string) {
    await assertSelf(userId);
    const { error } = await db().rpc('admin_remove_job_media', { p_media_id: mediaId });
    fail(error);
    emit();
  },
  async setDemoAdmin(_userId: string, _enabled: boolean) {
    throw new Error('Admin access is granted in the database, not in the app.');
  },
  async fileReport(userId: string, input: { targetType: ReportTargetType; targetId: string; reason: ReportReason; details: string | null }) {
    await assertSelf(userId);
    const { data, error } = await db().from('reports').insert({
      reporter_id: userId,
      target_type: input.targetType,
      target_profile_id: input.targetType === 'person' ? input.targetId : null,
      target_professional_id: input.targetType === 'professional' ? input.targetId : null,
      target_media_id: input.targetType === 'job_media' ? input.targetId : null,
      reason: input.reason,
      details: input.details?.trim() || null,
      status: 'open',
    }).select(REPORT_COLUMNS).single();
    fail(error);
    emit();
    return data as Report;
  },
  async adminDecideApplication(userId: string, professionalId: string, decision: 'approved' | 'rejected', reason: string | null) {
    await assertSelf(userId);
    const { error } = await db().rpc('admin_decide_application', {
      p_professional_id: professionalId,
      p_decision: decision,
      p_reason: reason,
    });
    fail(error);
    emit();
  },
  async adminSetVerified(userId: string, professionalId: string, verified: boolean) {
    await assertSelf(userId);
    const { error } = await db().rpc('admin_set_verified', {
      p_professional_id: professionalId,
      p_verified: verified,
    });
    fail(error);
    emit();
  },
  async adminResolveReport(userId: string, reportId: string, status: 'resolved' | 'dismissed', note: string | null) {
    await assertSelf(userId);
    const { error } = await db().rpc('admin_resolve_report', {
      p_report_id: reportId,
      p_status: status,
      p_note: note,
    });
    fail(error);
    emit();
  },
  async deleteAccount(userId: string) {
    await assertSelf(userId);
    const { error } = await db().rpc('delete_own_account');
    fail(error);
    clearPasswordRecovery();
    await db().auth.signOut();
    emit();
  },
  async createNomination(userId: string, input: NominationInput) {
    await assertSelf(userId);
    const { data, error } = await db().rpc('create_nomination', {
      p_name: input.name, p_category: input.category, p_email: input.email, p_phone: input.phone,
      p_business_name: input.business_name, p_town: input.town, p_slot_id: input.slot_id,
      p_trust_note: input.trust_note, p_consent: input.consent,
    });
    fail(error);
    const row = Array.isArray(data) ? data[0] : data;
    emit();
    return { nomination: { id: row.nomination_id } as Nomination, token: row.invite_token as string };
  },
  async listNominations(userId: string) {
    await assertSelf(userId);
    return loadNominations();
  },
  async cancelNomination(userId: string, nominationId: string) {
    await assertSelf(userId);
    const { error } = await db().rpc('cancel_nomination', { p_nomination_id: nominationId });
    fail(error);
    emit();
  },
  async previewNomination(token: string) {
    const { data, error } = await db().rpc('preview_nomination', { p_token: token });
    fail(error);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error('This invite could not be found.');
    return { name: row.name as string, category: row.category as string, town: (row.town as string | null) ?? null, status: row.status as string, nominator: row.nominator as string };
  },
  async claimNomination(token: string, userId: string) {
    await assertSelf(userId);
    const { data, error } = await db().rpc('claim_nomination', { p_token: token });
    fail(error);
    emit();
    return data as Nomination;
  },
  async declineNomination(token: string) {
    const { error } = await db().rpc('decline_nomination', { p_token: token });
    fail(error);
    emit();
  },
  async loadSampleNetwork(_currentUserId: string) {
    throw new Error('Sample network is only available in the on-device demo.');
  },
  async loadBusySampleNetwork(_currentUserId: string) {
    throw new Error('Sample network is only available in the on-device demo.');
  },
  async resetDemo() {
    throw new Error('Demo reset is only available in the on-device demo.');
  },
};
