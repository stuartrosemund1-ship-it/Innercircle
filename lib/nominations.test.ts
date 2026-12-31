import assert from 'node:assert/strict';
import test from 'node:test';
import { nominatedApplicationIssues } from './application.ts';
import { findDuplicateNomination, nominationIssues, normalizeUkPhone } from './nominations.ts';
import type { Nomination, NominationInput, ProfessionalApplicationInput } from '../types/index.ts';

const base: NominationInput = {
  name: 'Nadia Hussain',
  category: 'Electricians and Plumbers',
  email: 'nadia@example.com',
  phone: '07700 900123',
  business_name: '',
  town: 'Bristol',
  slot_id: null,
  trust_note: 'She rewired our kitchen and explained every step.',
  consent: true,
};

test('accepts a UK mobile and a +44 number, and rejects a short number', () => {
  assert.equal(normalizeUkPhone('07700 900123'), '07700900123');
  assert.equal(normalizeUkPhone('+44 7700 900123'), '07700900123');
  assert.equal(normalizeUkPhone('0117 496 0123'), '01174960123');
  assert.equal(normalizeUkPhone('12345'), null);
});

test('requires a name, a contact, a trust note, and consent', () => {
  assert.deepEqual(nominationIssues(base), []);
  const issues = nominationIssues({ ...base, name: '', email: '', phone: '', trust_note: '', consent: false });
  assert.ok(issues.some((issue) => issue.includes('name')));
  assert.ok(issues.some((issue) => issue.includes('phone number or an email')));
  assert.ok(issues.some((issue) => issue.includes('trust')));
  assert.ok(issues.some((issue) => issue.includes('happy to be contacted')));
});

test('dedupes an open nomination by the same email or phone', () => {
  const open = {
    id: 'nom-1', nominator_id: 'user-1', name: 'Nadia', category: 'Electricians and Plumbers',
    business_name: null, town: null, slot_id: null, trust_note: 'Known for years.', status: 'invited',
    invite_token_hash: 'hash', email: 'nadia@example.com', phone: '07700900123', claimed_by: null,
    professional_id: null, expires_at: new Date(Date.now() + 86400000).toISOString(), created_at: new Date().toISOString(), claimed_at: null,
  } as Nomination;
  assert.equal(findDuplicateNomination([open], 'nadia@example.com', null)?.id, 'nom-1');
  assert.equal(findDuplicateNomination([open], null, '07700900123')?.id, 'nom-1');
  assert.equal(findDuplicateNomination([{ ...open, status: 'declined', email: null, phone: null }], 'nadia@example.com', '07700900123'), undefined);
});

test('a nominator vouch lets the application through, and one extra voucher is allowed', () => {
  const input = {
    name: 'Nadia Hussain', category: 'Electricians and Plumbers', bio: null, location: 'Bristol',
    website: null, contact_email: null, contact_phone: null, experience: '9 years', availability: null, avatar_url: null,
    years_experience: 9, licence_number: 'NICEIC-1', licence_issuer: 'NICEIC', service_area: 'Bristol',
    photo_id_path: 'id.jpg', insurance_doc_path: 'ins.pdf', qualification_doc_path: null, conduct_accepted: true,
    price_min: null, price_max: null, currency: 'GBP', pricing_unit: null, pricing_notes: null,
    referee_ids: [], submit: true,
  } as ProfessionalApplicationInput;
  assert.deepEqual(nominatedApplicationIssues(input, true), []);
  assert.ok(nominatedApplicationIssues(input, false).includes('Choose 1 or 2 connections to vouch for you.'));
  assert.deepEqual(nominatedApplicationIssues({ ...input, referee_ids: ['friend'] }, true), []);
  assert.ok(nominatedApplicationIssues({ ...input, referee_ids: ['a', 'b'] }, true).some((issue) => issue.includes('one more')));
});
