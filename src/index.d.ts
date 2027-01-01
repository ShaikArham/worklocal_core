export type Schedule = 'full-time' | 'part-time' | 'both' | 'unknown';
export type Status = 'open' | 'closed' | 'unknown';

export interface Observation {
  employer: string;
  title: string;
  location: string;
  url: string;
  observedAt: string;
  requisition?: string | null;
  deadline?: string | null;
  status?: Status | null;
  schedule?: string | null;
}
export interface Options {
  asOf?: string;
  timeZone?: string;
  /** Exact ASCII hostnames. An empty array admits no hosts. */
  allowedHosts?: readonly string[];
}
export type ReviewReason = 'ambiguous-reference' | 'conflicting-evidence' |
  'unconfirmed' | 'possible-reopening' | 'missing-deadline';
export type RejectionReason = 'invalid-row' | 'unexpected-field' | 'missing-label' |
  'invalid-url' | 'unapproved-host' | 'invalid-observation' | 'invalid-status' |
  'invalid-requisition' | 'contact-marker' | 'invalid-deadline';
export interface Listing extends Required<Observation> {
  status: Status;
  schedule: Schedule;
  firstSeen: string;
  observations: number;
  reason: 'open' | 'closed' | 'expired' | ReviewReason;
}
export interface Catalogue {
  open: (Listing & {reason: 'open'; status: 'open'})[];
  closed: (Listing & {reason: 'closed' | 'expired'})[];
  review: (Listing & {reason: ReviewReason})[];
  rejected: {index: number; reason: RejectionReason}[];
}
export interface Counts {
  observations: number;
  open: number;
  closed: number;
  review: number;
  rejected: number;
  schedules: Record<Schedule, number>;
}
export function canonicalJobUrl(value: unknown): string | null;
export function classifySchedule(label: unknown): Schedule;
export function buildCatalogue(records: readonly unknown[], options?: Options): Catalogue;
export function catalogueCounts(records: readonly unknown[], options?: Options): Counts;
export function filterJobs<T extends Pick<Listing,'title' | 'employer' | 'location' | 'schedule'>>(
  jobs: readonly T[], options?: {query?: string; location?: string; schedule?: Schedule | 'any'}
): T[];
