import type { Nomination, NominationInput, NominationStatus } from '@/types';

export const NOMINATION_LIMIT = 10;
export const NOMINATION_DAYS = 14;
const OPEN: NominationStatus[] = ['invited', 'claimed', 'applied'];

export function nominationStatusLabel(status: NominationStatus): string {
  if (status === 'invited') return 'Invited';
  if (status === 'claimed') return 'Claimed';
  if (status === 'applied') return 'Applied';
  if (status === 'approved') return 'Approved';
  if (status === 'declined') return 'Declined';
  if (status === 'expired') return 'Expired';
  return 'Cancelled';
}

export function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  if (!email) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** Accepts UK mobiles and landlines, including +44 and 0044. */
export function normalizeUkPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  let digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('+44')) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith('0044')) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith('44') && digits.length >= 12) digits = `0${digits.slice(2)}`;
  digits = digits.replace(/\D/g, '');
  if (/^07\d{9}$/.test(digits)) return digits;
  if (/^0[123]\d{8,9}$/.test(digits)) return digits;
  return null;
}

export function nominationIssues(input: NominationInput): string[] {
  const issues: string[] = [];
  if (!input.name.trim()) issues.push('Enter the professional’s name.');
  if (!input.category) issues.push('Choose a trade.');
  const email = input.email.trim();
  const phone = input.phone.trim();
  if (!email && !phone) issues.push('Add a phone number or an email address.');
  if (email && !normalizeEmail(email)) issues.push('Enter a valid email address.');
  if (phone && !normalizeUkPhone(phone)) issues.push('Enter a UK phone number.');
  if (!input.trust_note.trim()) issues.push('Say why you trust them.');
  if (!input.consent) issues.push('Confirm you know this person and they are happy to be contacted.');
  return issues;
}

export function isOpenNomination(status: NominationStatus): boolean {
  return OPEN.includes(status);
}

export function findDuplicateNomination(nominations: Nomination[], email: string | null, phone: string | null): Nomination | undefined {
  return nominations.find((item) => {
    if (!isOpenNomination(item.status)) return false;
    if (email && item.email && item.email === email) return true;
    if (phone && item.phone && item.phone === phone) return true;
    return false;
  });
}

export function openNominationCount(nominations: Nomination[], nominatorId: string): number {
  return nominations.filter((item) => item.nominator_id === nominatorId && isOpenNomination(item.status)).length;
}

export function nominationExpired(nomination: Pick<Nomination, 'status' | 'expires_at'>, now = Date.now()): boolean {
  return nomination.status === 'invited' && new Date(nomination.expires_at).getTime() <= now;
}

export function nominationExpiry(from = new Date()): string {
  return new Date(from.getTime() + NOMINATION_DAYS * 86400000).toISOString();
}
