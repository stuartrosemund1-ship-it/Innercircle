import assert from 'node:assert/strict';
import test from 'node:test';
import { applicationIssues } from './application.ts';
import type { ProfessionalApplicationInput } from '../types/index.ts';

const complete: ProfessionalApplicationInput = {
  name: 'Alex Rivera',
  category: 'Personal Training and Fitness',
  bio: null,
  location: 'Bristol',
  website: null,
  contact_email: null,
  contact_phone: null,
  experience: '8 years',
  availability: null,
  avatar_url: null,
  years_experience: 8,
  licence_number: 'PT-18420',
  licence_issuer: 'CIMSPA',
  service_area: 'Bristol',
  photo_id_path: 'professionals/sample/photo-id.jpg',
  insurance_doc_path: 'professionals/sample/insurance.pdf',
  qualification_doc_path: null,
  conduct_accepted: true,
  price_min: null,
  price_max: null,
  currency: 'GBP',
  pricing_unit: null,
  pricing_notes: null,
  referee_ids: ['ref-1'],
  submit: true,
};

test('an application can be submitted without a price range', () => {
  assert.deepEqual(applicationIssues(complete), []);
});

test('an application still needs a referee and the code of conduct', () => {
  const issues = applicationIssues({ ...complete, referee_ids: [], conduct_accepted: false });
  assert.ok(issues.includes('Choose 1 or 2 connections to vouch for you.'));
  assert.ok(issues.includes('Agree to the code of conduct.'));
  assert.equal(issues.some((issue) => issue.toLowerCase().includes('price')), false);
});
