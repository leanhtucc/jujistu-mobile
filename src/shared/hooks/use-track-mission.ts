/**
 * Reports a mission step where it happens (an athlete profile opened, a video watched).
 * Fire-and-forget: errors, a signed-out fan or a mission that is already done never reach
 * the viewer. Lives in shared because features cannot import the missions feature.
 */
import { QueryClientContext } from '@tanstack/react-query';
import { useContext, useEffect } from 'react';

import {
  apiRequest,
  MISSION_API_PATHS,
  SKIP_UNAUTHORIZED_HANDLER_HEADER,
  tokenManager,
} from '../services/api';

export type TrackedMissionAction =
  | 'WATCH_VIDEO'
  | 'VIEW_ATHLETE'
  | 'WATCH_LIVE';

const QUIET = { [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true' };

/** Posts `ref` to every open client-tracked mission of `action`; true when one was counted. */
export async function trackMission(
  action: TrackedMissionAction,
  ref: string,
): Promise<boolean> {
  if (!(await tokenManager.getAccessToken())) {
    return false;
  }
  // The server accepts refs of [A-Za-z0-9_.:-], at most 64 characters.
  const safeRef = ref.replace(/[^A-Za-z0-9_.:-]/g, '_').slice(0, 64);
  let counted = false;
  for (const period of ['DAILY', 'WEEKLY']) {
    const list = await apiRequest<{ items?: Record<string, unknown>[] }>(
      `${MISSION_API_PATHS.missions}?period=${period}`,
      { method: 'GET', headers: QUIET },
    );
    const open = (list?.items ?? []).filter(
      item =>
        item.action === action &&
        item.tracking === 'CLIENT' &&
        item.status === 'IN_PROGRESS' &&
        typeof item.code === 'string',
    );
    for (const item of open) {
      await apiRequest(MISSION_API_PATHS.progress(item.code as string), {
        method: 'POST',
        body: { ref: safeRef },
        headers: QUIET,
      });
      counted = true;
    }
  }
  return counted;
}

/**
 * Counts one step of `action` after the content has been on screen for `delayMs`; leaving
 * earlier counts nothing. A null `ref` (content not loaded) waits.
 */
export function useTrackMission(
  action: TrackedMissionAction,
  ref: string | null,
  delayMs = 0,
): void {
  const queryClient = useContext(QueryClientContext);
  useEffect(() => {
    if (!ref) {
      return undefined;
    }
    const timer = setTimeout(() => {
      trackMission(action, ref)
        .then(counted => {
          if (counted) {
            queryClient?.invalidateQueries({ queryKey: ['missions'] });
          }
        })
        .catch(() => undefined);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [action, delayMs, queryClient, ref]);
}
