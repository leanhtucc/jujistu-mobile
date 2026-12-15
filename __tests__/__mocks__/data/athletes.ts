/**
 * Athlete flow fixtures (test-only).
 * Flow: AthleteListScreen (search + discipline filter -> rows, spotlight) ->
 * AthleteJourneyScreen (hero, stats, career timeline with filters, rivals).
 * Covers: full profile, sparse profile (no career / rivals / stats), long names, lists
 * (many, one, none), search and discipline variants, rivals incl. trailing.
 * Not here: the real roster (see `athlete-content.ts`). Fake data only.
 */
import type {
  IAthleteProfile,
  IAthleteRival,
  IAthleteSummary,
  ICareerEvent,
  ICareerMilestone,
  ICareerYear,
} from '@jujistu/features/athletes/types/athlete.types';

const PHOTO = { uri: 'https://example.test/athletes/photo.jpg' };

/** Athlete with a published journey. */
export const ATHLETE_WITH_PROFILE: IAthleteSummary = {
  id: 'fx-ath-full',
  name: 'Nguyễn Văn Thử',
  team: 'CLB Thử Nghiệm',
  division: '69 kg',
  disciplines: ['Newaza Gi', 'Newaza NoGi'],
  goldMedals: 5,
  belt: 'purple',
  hasProfile: true,
};

/** Athlete without a journey: opening raises the "being updated" notice. */
export const ATHLETE_NO_PROFILE: IAthleteSummary = {
  id: 'fx-ath-sparse',
  name: 'Lê Chưa Hồ Sơ',
  team: 'CLB Mới',
  division: '56 kg',
  disciplines: ['Fighting'],
  goldMedals: 0,
  hasProfile: false,
};

/** Very long name, team and division, with no belt. */
export const ATHLETE_LONG_NAME: IAthleteSummary = {
  id: 'fx-ath-long',
  name: 'Nguyễn Hoàng Thiên Bảo Trần Đức Anh Minh Khoa Phạm Gia Thử Nghiệm',
  team: 'Câu lạc bộ Jujitsu thể thao thanh thiếu niên tỉnh Thái Nguyên mở rộng',
  division: 'Trên 100 kg · Hạng mở rộng',
  disciplines: ['Duo'],
  goldMedals: 99,
  hasProfile: true,
};

/** Many athletes: mixed disciplines, diacritic names, one without profile. */
export const ATHLETE_LIST: readonly IAthleteSummary[] = [
  ATHLETE_WITH_PROFILE,
  ATHLETE_NO_PROFILE,
  ATHLETE_LONG_NAME,
  {
    id: 'fx-ath-dd',
    name: 'Đỗ Đức Anh',
    team: 'Thái Nguyên',
    division: '62 kg',
    disciplines: ['Newaza Gi', 'Fighting'],
    goldMedals: 2,
    belt: 'blue',
    hasProfile: true,
  },
];

/** Search inputs for the roster search box: no-diacritics hit, team hit, no hit, blank. */
export const ATHLETE_SEARCH_QUERIES = {
  withoutDiacritics: 'duc anh',
  byTeam: 'thai nguyen',
  noHit: 'khong-co-vdv-nao',
  blank: '   ',
} as const;

/** Single-athlete list. */
export const ATHLETE_LIST_SINGLE: readonly IAthleteSummary[] = [
  ATHLETE_WITH_PROFILE,
];

/** Empty roster. */
export const ATHLETE_LIST_EMPTY: readonly IAthleteSummary[] = [];

/** Medal event with a pending final: carries video and a live badge. */
export const CAREER_EVENT_LIVE: ICareerEvent = {
  kind: 'event',
  id: 'fx-ev-live',
  dateLabel: '01/2026',
  name: 'Giải Thử Nghiệm',
  division: '69 kg',
  outcome: 'CK 20:00',
  outcomeVariant: 'outline',
  isMedal: false,
  record: '2T · 0B',
  hasVideo: true,
  isLive: true,
  matches: [
    {
      round: 'Chung kết',
      result: 'pending',
      opponent: 'Đối Thủ Thử',
      team: 'CLB Khác',
      method: '',
      hasVideo: false,
    },
  ],
};

/** Finished medal event, no video and no matches recorded. */
export const CAREER_EVENT_MEDAL: ICareerEvent = {
  kind: 'event',
  id: 'fx-ev-medal',
  dateLabel: '06/2025',
  name: 'Cúp Thử Nghiệm',
  division: '62 kg',
  outcome: 'HCV',
  outcomeVariant: 'accent',
  isMedal: true,
  record: '3T · 0B',
  hasVideo: false,
  isLive: false,
  matches: [],
};

/** Non-medal event with a recorded video. */
export const CAREER_EVENT_VIDEO_ONLY: ICareerEvent = {
  ...CAREER_EVENT_MEDAL,
  id: 'fx-ev-video',
  name: 'Giải Có Video',
  outcome: '',
  outcomeVariant: 'neutral',
  isMedal: false,
  hasVideo: true,
};

/** Career milestone (no result, no video). */
export const CAREER_MILESTONE: ICareerMilestone = {
  kind: 'milestone',
  id: 'fx-ms',
  dateLabel: '01/2024',
  icon: 'medal',
  title: 'Lên đai tím',
  description: 'Được thăng đai tím sau kỳ thi thử nghiệm.',
};

/** Career with every item kind, across two years. */
export const CAREER_FULL: readonly ICareerYear[] = [
  { year: '2026', items: [CAREER_EVENT_LIVE, CAREER_EVENT_VIDEO_ONLY] },
  { year: '2025', items: [CAREER_EVENT_MEDAL, CAREER_MILESTONE] },
];

/** Career with a year that holds only a milestone (disappears under medal filters). */
export const CAREER_MILESTONE_ONLY: readonly ICareerYear[] = [
  { year: '2024', items: [CAREER_MILESTONE] },
];

/** Rivals: one leading and one trailing head-to-head. */
export const RIVALS_LIST: readonly IAthleteRival[] = [
  {
    name: 'Đối Thủ Một',
    team: 'CLB A',
    record: '3-1',
    meetings: 4,
    trailing: false,
  },
  {
    name: 'Đối Thủ Hai',
    team: 'CLB B',
    record: '0-2',
    meetings: 2,
    trailing: true,
  },
];

/** No rivals recorded. */
export const RIVALS_EMPTY: readonly IAthleteRival[] = [];

/** Full profile: stats, medals, career and rivals all populated. */
export const PROFILE_FULL: IAthleteProfile = {
  athleteId: ATHLETE_WITH_PROFILE.id,
  overline: 'HỒ SƠ VĐV',
  subtitle: 'Hạng 69 kg · CLB Thử Nghiệm',
  belt: 'purple',
  beltDegrees: 2,
  beltLabel: 'Đai tím',
  yearsRange: '2020 - 2026',
  photo: PHOTO,
  stats: [
    { value: '64', label: 'Trận' },
    { value: '85%', label: 'Thắng' },
  ],
  medals: [
    { label: 'HCV', variant: 'accent', count: 5 },
    { label: 'HCB', variant: 'neutral', count: 2 },
    { label: 'HCĐ', variant: 'outline', count: 0 },
  ],
  career: CAREER_FULL,
  rivals: RIVALS_LIST,
};

/** Sparse profile: no stats, medals, career or rivals. */
export const PROFILE_SPARSE: IAthleteProfile = {
  ...PROFILE_FULL,
  athleteId: ATHLETE_NO_PROFILE.id,
  belt: 'white',
  beltDegrees: 0,
  beltLabel: 'Đai trắng',
  stats: [],
  medals: [],
  career: [],
  rivals: RIVALS_EMPTY,
};
