let pendingNominationToken: string | null = null;

export function setPendingNomination(token: string) { pendingNominationToken = token; }
export function getPendingNomination() { return pendingNominationToken; }
export function clearPendingNomination() { pendingNominationToken = null; }
