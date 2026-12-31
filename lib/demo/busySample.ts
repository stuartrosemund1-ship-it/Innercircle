import {
  DEFAULT_NOTIFICATION_PREFERENCES, DEFAULT_PRIVACY,
  type Connection, type JobMedia, type LifeTeamPick, type LifeTeamSlot, type Professional, type ProfessionalRecommendation,
  type Nomination, type ProfessionalReview, type Profile, type ServiceRequest,
} from '@/types';
import { LIFE_TEAM_ROLES } from '@/lib/lifeTeam';
import { createId, nowIso } from '@/lib/id';
import type { DemoState } from '@/lib/demo/store';

const PEOPLE: { name: string; city: string; bio: string }[] = [
  { name: 'Sarah Chen', city: 'Bristol', bio: 'Neighbour who knows the local trades.' },
  { name: 'James Okonkwo', city: 'Bristol', bio: 'Colleague with careful recommendations.' },
  { name: 'Aisha Rahman', city: 'Manchester', bio: 'University friend, now nearby.' },
  { name: 'Tom Hughes', city: 'Leeds', bio: 'Runs a small workshop.' },
  { name: 'Priya Shah', city: 'Birmingham', bio: 'Keeps a short list of people she trusts.' },
  { name: 'Callum Fraser', city: 'Glasgow', bio: 'Old flatmate.' },
  { name: 'Nia Williams', city: 'Cardiff', bio: 'Cousin who asks before she recommends.' },
  { name: 'Oliver Bennett', city: 'London', bio: 'Works in the same building.' },
  { name: 'Freya Campbell', city: 'Edinburgh', bio: 'Met through a walking group.' },
  { name: 'Hassan Ali', city: 'Leicester', bio: 'Family friend.' },
  { name: 'Megan O\'Neill', city: 'Belfast', bio: 'School friend.' },
  { name: 'Daniel Kowalski', city: 'Nottingham', bio: 'Shares a allotment.' },
  { name: 'Lucy Hart', city: 'Brighton', bio: 'Neighbour from the last flat.' },
  { name: 'Ben Carter', city: 'Sheffield', bio: 'Five-a-side teammate.' },
  { name: 'Amara Okeke', city: 'Liverpool', bio: 'Introduced by Sarah.' },
  { name: 'Rhys Evans', city: 'Swansea', bio: 'Brother-in-law.' },
  { name: 'Chloe Martin', city: 'Oxford', bio: 'Book-club friend.' },
  { name: 'Yusuf Ibrahim', city: 'Bradford', bio: 'Knows the local garages.' },
  { name: 'Hannah Brooks', city: 'York', bio: 'Former colleague.' },
  { name: 'Lewis Grant', city: 'Newcastle', bio: 'Climbing partner.' },
  { name: 'Sofia Petrova', city: 'Cambridge', bio: 'Parent at the same nursery.' },
  { name: 'Jack Murphy', city: 'Southampton', bio: 'Helped with a house move.' },
  { name: 'Emily Walsh', city: 'Norwich', bio: 'Friend from a previous job.' },
  { name: 'Ibrahim Diallo', city: 'Coventry', bio: 'Gym friend.' },
  { name: 'Grace Thompson', city: 'Bath', bio: 'Lives two streets away.' },
];

const PROS: {
  name: string; role: string; category: Professional['category']; city: string;
  verified: boolean;
}[] = [
  { name: 'Tom Adeyemi', role: 'Plumber', category: 'Electricians and Plumbers', city: 'Bristol', verified: true },
  { name: 'Ibrahim Khan', role: 'Electrician', category: 'Electricians and Plumbers', city: 'Bristol', verified: true },
  { name: 'Ruth Calder', role: 'Builder', category: 'Home Maintenance', city: 'Bath', verified: true },
  { name: 'Neil Foster', role: 'Mechanic', category: 'Mechanics and Automotive', city: 'Bristol', verified: true },
  { name: 'Helen Crowe', role: 'Accountant', category: 'Accountants and Financial Advisers', city: 'Bristol', verified: true },
  { name: 'Owen Clarke', role: 'Solicitor', category: 'Lawyers', city: 'Bristol', verified: true },
  { name: 'Saira Malik', role: 'Financial adviser', category: 'Accountants and Financial Advisers', city: 'Bath', verified: true },
  { name: 'Dr Paul Brennan', role: 'GP/Doctor', category: 'Health and Wellbeing', city: 'Bristol', verified: true },
  { name: 'Dr Anita Shah', role: 'Dentist', category: 'Health and Wellbeing', city: 'Bristol', verified: true },
  { name: 'Alex Rivera', role: 'Personal trainer', category: 'Personal Training and Fitness', city: 'Bristol', verified: true },
  { name: 'Louise Grant', role: 'Estate agent', category: 'Other Services', city: 'Bristol', verified: true },
  { name: 'Maya Cole', role: 'Cleaner', category: 'Cleaners and Gardeners', city: 'Bristol', verified: false },
  { name: 'Chris Palmer', role: 'Gardener', category: 'Cleaners and Gardeners', city: 'Bath', verified: true },
  { name: 'Elena Rossi', role: 'Hairdresser', category: 'Hairdressers and Beauty', city: 'Bristol', verified: true },
  { name: 'Jonah Ellis', role: 'Plumber', category: 'Electricians and Plumbers', city: 'Keynsham', verified: false },
  { name: 'Fatima Begum', role: 'Accountant', category: 'Accountants and Financial Advisers', city: 'Bristol', verified: true },
  { name: 'Mark Dunne', role: 'Electrician', category: 'Electricians and Plumbers', city: 'Bristol', verified: false },
  { name: 'Hannah Price', role: 'Personal trainer', category: 'Personal Training and Fitness', city: 'Bristol', verified: true },
  { name: 'Gareth Lloyd', role: 'Mechanic', category: 'Mechanics and Automotive', city: 'Bristol', verified: true },
  { name: 'Nina Shah', role: 'Cleaner', category: 'Cleaners and Gardeners', city: 'Bristol', verified: false },
];

function profile(name: string, city: string, bio: string): Profile {
  const slug = name.toLowerCase().replace(/[^a-z]+/g, '.');
  return {
    id: createId('user'), email: `${slug}.busy@lifecircle.dev`, full_name: name, avatar_url: null, bio, city,
    interests: [], privacy: { ...DEFAULT_PRIVACY }, notification_preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    onboarding_completed: true, is_admin: false, terms_accepted_at: nowIso(), created_at: nowIso(),
  };
}

function professional(createdBy: string, spec: (typeof PROS)[number]): Professional {
  const now = nowIso();
  return {
    id: createId('pro'), owner_user_id: null, created_by: createdBy, name: spec.name, category: spec.category,
    bio: `${spec.role} working across ${spec.city}.`, location: spec.city, website: null, contact_email: null, contact_phone: null,
    experience: 'Established local practice', availability: 'Weekdays', avatar_url: null, years_experience: 9,
    licence_number: null, licence_issuer: null, service_area: spec.city, photo_id_path: null, insurance_doc_path: null,
    qualification_doc_path: null, conduct_accepted_at: now, application_status: 'approved', application_rejection_reason: null,
    application_submitted_at: now, application_reviewed_at: now, price_min: null, price_max: null, currency: 'GBP',
    pricing_unit: null, pricing_notes: null,
    qualifications: [spec.role], portfolio: [], typical_response_time: 'Usually replies within a day', life_role: spec.role,
    social_links: {}, verification_status: spec.verified ? 'verified' : 'unverified', is_verified: spec.verified,
    verified_at: spec.verified ? now : null, created_at: now,
  };
}

/** Replaces local demo relationships with a busy UK circle. The signed-in profile stays. */
export function seedBusySample(state: DemoState, currentUserId: string) {
  const me = state.profiles.find((item) => item.id === currentUserId);
  if (!me) throw new Error('Sign in before loading the sample.');
  const password = state.sessionPasswordByEmail[me.email];
  state.profiles = [me];
  state.sessionPasswordByEmail = password ? { [me.email]: password } : {};
  state.connections = [];
  state.professionals = [];
  state.references = [];
  state.recommendations = [];
  state.personalTrusts = [];
  state.introductions = [];
  state.conversations = [];
  state.conversationMembers = [];
  state.messages = [];
  state.invitations = [];
  state.notifications = [];
  state.reports = [];
  state.serviceRequests = [];
  state.reviews = [];
  state.lifeTeamSlots = [];
  state.lifeTeamPicks = [];
  state.lifeTeamAsks = [];
  state.lifeTeamReplies = [];
  state.jobMedia = [];
  state.nominations = [];

  const people = PEOPLE.map((item) => profile(item.name, item.city, item.bio));
  state.profiles.push(...people);
  for (const person of people) state.sessionPasswordByEmail[person.email] = 'demo-only';
  const now = nowIso();
  state.connections.push(...people.map((person, index): Connection => ({
    id: createId('conn'),
    requester_id: index % 2 === 0 ? currentUserId : person.id,
    recipient_id: index % 2 === 0 ? person.id : currentUserId,
    status: 'accepted', created_at: now, updated_at: now,
  })));
  const invitees = [
    profile('Paula Jenkins', 'Exeter', 'Asked to join your circle.'),
    profile('Moira Singh', 'Derby', 'Met through a neighbour.'),
  ];
  state.profiles.push(...invitees);
  state.connections.push(...invitees.map((person): Connection => ({
    id: createId('conn'), requester_id: person.id, recipient_id: currentUserId, status: 'pending', created_at: now, updated_at: now,
  })));

  const pros = PROS.map((spec, index) => professional(people[index % people.length].id, spec));
  state.professionals.push(...pros);
  const byName = (name: string) => pros.find((item) => item.name === name)!;

  for (const pro of pros) {
    state.personalTrusts.push({ id: createId('trust'), user_id: currentUserId, professional_id: pro.id, source_introduction_id: null, created_at: now });
  }

  const sharedNames = ['Tom Adeyemi', 'Ibrahim Khan', 'Helen Crowe', 'Owen Clarke', 'Alex Rivera', 'Dr Anita Shah', 'Neil Foster', 'Maya Cole', 'Ruth Calder'];
  sharedNames.forEach((name, index) => {
    const pro = byName(name);
    const first = people[index % people.length];
    const second = people[(index + 5) % people.length];
    const third = people[(index + 11) % people.length];
    const rec = (recommenderId: string, note: string): ProfessionalRecommendation => ({
      id: createId('rec'), recommender_id: recommenderId, professional_id: pro.id, note, visibility: 'connections', status: 'active', created_at: now,
    });
    state.recommendations.push(rec(first.id, `${first.full_name.split(' ')[0]} has used ${pro.name}.`), rec(second.id, `Recommended after a recent job.`));
    if (index < 4) state.recommendations.push(rec(third.id, 'Would book again.'));
  });
  for (const pro of pros.filter((item) => !sharedNames.includes(item.name))) {
    const recommender = people[pros.indexOf(pro) % people.length];
    state.recommendations.push({
      id: createId('rec'), recommender_id: recommender.id, professional_id: pro.id, note: 'Solid local recommendation.',
      visibility: 'connections', status: 'active', created_at: now,
    });
  }

  const slots: LifeTeamSlot[] = LIFE_TEAM_ROLES.map((profession) => ({
    id: createId('slot'), owner_id: currentUserId, profession, custom: false, created_at: now,
  }));
  const gardener: LifeTeamSlot = { id: createId('slot'), owner_id: currentUserId, profession: 'Gardener', custom: true, created_at: now };
  const hairdresser: LifeTeamSlot = { id: createId('slot'), owner_id: currentUserId, profession: 'Hairdresser', custom: true, created_at: now };
  state.lifeTeamSlots.push(...slots, gardener, hairdresser);
  const lead: Record<string, string> = {
    Plumber: 'Tom Adeyemi', Electrician: 'Ibrahim Khan', Builder: 'Ruth Calder', Mechanic: 'Neil Foster',
    Accountant: 'Helen Crowe', Solicitor: 'Owen Clarke', 'Financial adviser': 'Saira Malik', 'GP/Doctor': 'Dr Paul Brennan',
    Dentist: 'Dr Anita Shah', 'Personal trainer': 'Alex Rivera', 'Estate agent': 'Louise Grant', Cleaner: 'Maya Cole',
    Gardener: 'Chris Palmer', Hairdresser: 'Elena Rossi',
  };
  const backup: Record<string, string> = {
    Plumber: 'Jonah Ellis', Electrician: 'Mark Dunne', Accountant: 'Fatima Begum', Mechanic: 'Gareth Lloyd',
    'Personal trainer': 'Hannah Price', Cleaner: 'Nina Shah',
  };
  for (const slot of state.lifeTeamSlots) {
    const pick = (professionalId: string, rank: 1 | 2): LifeTeamPick => ({
      id: createId('pick'), slot_id: slot.id, professional_id: professionalId, rank, created_at: now,
    });
    state.lifeTeamPicks.push(pick(byName(lead[slot.profession]).id, 1));
    if (backup[slot.profession]) state.lifeTeamPicks.push(pick(byName(backup[slot.profession]).id, 2));
  }

  const reviewed = ['Alex Rivera', 'Tom Adeyemi', 'Owen Clarke', 'Helen Crowe', 'Ibrahim Khan', 'Dr Anita Shah'];
  reviewed.forEach((name, index) => {
    const pro = byName(name);
    const author = people[index];
    const review: ProfessionalReview = {
      id: createId('review'), professional_id: pro.id, author_id: author.id, rating: index % 2 === 0 ? 5 : 4,
      body: `${pro.name} was clear about the price and finished when they said they would.`,
      owner_reply: index === 0 ? 'Thank you. Glad it helped.' : null, replied_at: index === 0 ? now : null, created_at: now,
    };
    state.reviews.push(review);
  });

  const quote = (professionalId: string, memberId: string, service: string, status: ServiceRequest['status'], budget: number): ServiceRequest => ({
    id: createId('req'), professional_id: professionalId, member_id: memberId, service_needed: service,
    preferred_dates: 'Next fortnight', location: 'Bristol', budget, notes: null, status, proposed_time: status === 'proposed' ? 'Thursday 10:00' : null,
    created_at: now, updated_at: now,
  });
  const alexJob = quote(byName('Alex Rivera').id, currentUserId, 'Six-week strength block', 'completed', 50);
  const tomJob = quote(byName('Tom Adeyemi').id, people[0].id, 'Leaking kitchen tap', 'completed', 80);
  const owenJob = quote(byName('Owen Clarke').id, people[1].id, 'Tenancy query', 'completed', 220);
  state.serviceRequests.push(
    alexJob, tomJob, owenJob,
    quote(byName('Ibrahim Khan').id, currentUserId, 'Replace a faulty socket', 'pending', 90),
    quote(byName('Helen Crowe').id, currentUserId, 'Self-assessment check', 'proposed', 140),
    quote(byName('Neil Foster').id, people[3].id, 'MOT advisories', 'accepted', 120),
    quote(byName('Maya Cole').id, people[4].id, 'End-of-tenancy clean', 'completed', 140),
  );

  const media = (partial: Omit<JobMedia, 'id' | 'created_at' | 'consent_status'>): JobMedia => ({
    id: createId('media'), consent_status: 'approved', created_at: now, ...partial,
  });
  state.jobMedia.push(
    media({ professional_id: byName('Alex Rivera').id, service_request_id: alexJob.id, review_id: null, uploaded_by: people[0].id, kind: 'image', template: 'progress', title: 'Squat form check', location_area: 'Bristol', job_date: '2026-09-12', summary_text: null, media_path: 'jobs/alex-form.jpg', before_path: null, duration_seconds: null }),
    media({ professional_id: byName('Alex Rivera').id, service_request_id: alexJob.id, review_id: null, uploaded_by: people[0].id, kind: 'video', template: 'progress', title: 'Twelve-week check-in', location_area: 'Bristol', job_date: '2026-10-02', summary_text: null, media_path: 'jobs/alex-checkin.mp4', before_path: null, duration_seconds: 8 }),
    media({ professional_id: byName('Tom Adeyemi').id, service_request_id: tomJob.id, review_id: null, uploaded_by: people[0].id, kind: 'image', template: 'before_after', title: 'Kitchen tap replaced', location_area: 'BS6', job_date: '2026-08-20', summary_text: null, media_path: 'jobs/plumber-after.jpg', before_path: 'jobs/plumber-before.jpg', duration_seconds: null }),
    media({ professional_id: byName('Owen Clarke').id, service_request_id: owenJob.id, review_id: null, uploaded_by: people[1].id, kind: 'summary', template: 'case_summary', title: 'Tenancy query', location_area: 'Bristol', job_date: '2026-02-11', summary_text: 'A short tenancy query. Names are left out. The repair clause was clarified and the notice period was written in plain English.', media_path: null, before_path: null, duration_seconds: null }),
    media({ professional_id: byName('Ruth Calder').id, service_request_id: null, review_id: null, uploaded_by: people[2].id, kind: 'image', template: 'portfolio', title: 'Rear extension shell', location_area: 'Bath', job_date: null, summary_text: null, media_path: 'jobs/alex-gym.jpg', before_path: null, duration_seconds: null }),
  );

  const notify = (type: DemoState['notifications'][number]['type'], title: string, body: string, reference: string | null) => {
    state.notifications.unshift({ id: createId('notif'), recipient_id: currentUserId, type, title, body, reference_id: reference, read_at: null, created_at: now });
  };
  notify('connection_request', 'Circle request', 'Paula Jenkins asked to join your circle.', invitees[0].id);
  notify('connection_request', 'Circle request', 'Moira Singh asked to join your circle.', invitees[1].id);
  notify('recommendation_shared', 'New recommendation', 'Sarah Chen recommended Tom Adeyemi.', byName('Tom Adeyemi').id);
  notify('recommendation_shared', 'New recommendation', 'James Okonkwo recommended Owen Clarke.', byName('Owen Clarke').id);
  notify('service_request_update', 'Quote request sent', 'Your quote request to Ibrahim Khan is waiting for a reply.', null);
  notify('service_request_update', 'Time proposed', 'Helen Crowe proposed Thursday 10:00 for a self-assessment check.', null);
  notify('life_team_reply', 'A Life Team suggestion', 'Aisha Rahman suggested Mark Dunne as a backup electrician.', null);
  notify('recommendation_shared', 'Shared again', 'Nia Williams also recommended Alex Rivera.', byName('Alex Rivera').id);

  const electrician = state.lifeTeamSlots.find((slot) => slot.owner_id === currentUserId && slot.profession === 'Electrician');
  const leah = profile('Leah Morgan', 'Bristol', 'Nominated mechanic.');
  state.profiles.push(leah);
  state.sessionPasswordByEmail[leah.email] = 'demo-only';
  const leahPro: Professional = {
    ...professional(leah.id, { name: 'Leah Morgan', role: 'Mechanic', category: 'Mechanics and Automotive', city: 'Bristol', verified: false }),
    owner_user_id: leah.id, application_status: 'pending', application_submitted_at: now, application_reviewed_at: null,
    licence_number: 'IMI-4410', licence_issuer: 'IMI', photo_id_path: 'professionals/sample/photo-id/leah-morgan.jpg',
    insurance_doc_path: 'professionals/sample/insurance/leah-morgan.pdf', conduct_accepted_at: now, years_experience: 12,
    service_area: 'Bristol', is_verified: false, verification_status: 'unverified', verified_at: null,
  };
  state.professionals.push(leahPro);
  state.references.push({
    id: createId('ref'), professional_id: leahPro.id, applicant_id: leah.id, referee_id: currentUserId,
    status: 'confirmed', note: 'Leah serviced our car and explained the work.', created_at: now, responded_at: now,
  });
  const invite = (partial: Partial<Nomination> & Pick<Nomination, 'name' | 'category' | 'status' | 'trust_note'>): Nomination => ({
    id: createId('nomination'), nominator_id: currentUserId, business_name: null, town: 'Bristol', slot_id: null,
    invite_token_hash: partial.invite_token_plain ? demoHash(partial.invite_token_plain) : createId('hash'),
    email: null, phone: null, claimed_by: null, professional_id: null,
    expires_at: new Date(Date.now() + 10 * 86400000).toISOString(), created_at: now, claimed_at: null,
    ...partial,
  });
  state.nominations.push(
    invite({
      name: 'Nadia Hussain', category: 'Electricians and Plumbers', status: 'invited', business_name: 'Hussain Electrical',
      town: 'Bristol', slot_id: electrician?.id ?? null, trust_note: 'Nadia rewired our kitchen and left it tidy.',
      email: 'nadia.hussain@example.com', phone: '07700900123', invite_token_plain: 'demo-nadia-invite',
    }),
    invite({
      name: 'Leah Morgan', category: 'Mechanics and Automotive', status: 'applied', trust_note: 'Leah serviced our car and explained the work.',
      claimed_by: leah.id, professional_id: leahPro.id, claimed_at: now,
    }),
    invite({
      name: 'Samir Patel', category: 'Home Maintenance', status: 'declined', trust_note: 'Samir fitted our shelves.',
    }),
  );

  state.sampleDataLoaded = true;
}

function demoHash(token: string): string {
  let h = 0;
  for (let i = 0; i < token.length; i += 1) { h = (h << 5) - h + token.charCodeAt(i); h |= 0; }
  return `h_${Math.abs(h).toString(16)}_${token.length}`;
}
