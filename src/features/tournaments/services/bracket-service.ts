/**
 * Service sơ đồ nhánh đấu: đọc hạng mục của giải và sơ đồ của một hạng mục (API công khai, không gửi token).
 * Luồng: TournamentBracketTab -> useTournamentBracket -> service này -> competition service.
 * Server luôn trả điểm 0 - 0 trong sơ đồ nên ở đây bỏ qua điểm; điểm thật nằm ở màn điểm trực tiếp.
 */
import { apiRequest, TOURNAMENT_API_PATHS } from '@jujistu/shared/services/api';

import type {
  IBracket,
  IBracketCategory,
  IBracketMatch,
  IBracketSide,
  TBracketMatchStatus,
} from '../types/tournament.types';

type TWire = Record<string, unknown>;

const STATUS: Record<string, TBracketMatchStatus> = {
  SCHEDULED: 'waiting',
  FIGHTING: 'live',
  FINISHED: 'finished',
  BYE: 'bye',
};

const record = (value: unknown): TWire =>
  typeof value === 'object' && value !== null ? (value as TWire) : {};
const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

function list(value: unknown): readonly TWire[] {
  if (!Array.isArray(value)) {
    throw new Error('Malformed bracket: expected a list.');
  }
  return value.map(record);
}

/** Hạng mục đã công bố sơ đồ, giữ thứ tự server đã xếp; bản nháp và chưa bốc thăm thì bỏ. */
export function parseBracketCategories(
  value: unknown,
): readonly IBracketCategory[] {
  return list(value)
    .filter(category => category.bracket === 'published')
    .map(category => ({ id: Number(category.id), name: text(category.name) }));
}

function parseSide(value: unknown): IBracketSide {
  const side = record(value);
  return {
    name: text(side.name),
    club: text(side.club),
    isKnown: side.known === true,
    isWinner: side.state === 'win',
  };
}

function parseMatch(match: TWire): IBracketMatch {
  const status = STATUS[text(match.status)];
  if (typeof match.id !== 'number' || !status) {
    throw new Error('Malformed bracket match.');
  }
  return {
    id: match.id,
    bout: typeof match.bout === 'number' ? match.bout : null,
    status,
    red: parseSide(match.red),
    blue: parseSide(match.blue),
    // Trận chưa xong server trả "—" hoặc "Đang diễn ra", không phải cách thắng
    resultText: status === 'finished' ? text(match.result_text) : '',
  };
}

/** Đổi sơ đồ của một hạng mục; chưa công bố thì server trả body rỗng, ở đây là null. */
export function parseBracket(value: unknown): IBracket | null {
  if (!value) {
    return null;
  }
  return {
    rounds: list(record(value).rounds).map(round => ({
      label: text(round.label),
      matches: list(round.matches).map(parseMatch),
    })),
  };
}

/** Các hạng mục của giải đã có sơ đồ công bố. */
export async function listBracketCategoriesApi(
  tournamentId: string,
  signal?: AbortSignal,
): Promise<readonly IBracketCategory[]> {
  return parseBracketCategories(
    await apiRequest<unknown>(TOURNAMENT_API_PATHS.categories(tournamentId), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

/** Sơ đồ của một hạng mục, hoặc null khi ban tổ chức chưa công bố. */
export async function getBracketApi(
  categoryId: number,
  signal?: AbortSignal,
): Promise<IBracket | null> {
  return parseBracket(
    await apiRequest<unknown>(TOURNAMENT_API_PATHS.bracket(categoryId), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}
