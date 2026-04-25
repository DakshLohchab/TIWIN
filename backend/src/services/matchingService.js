import { env } from "../config/env.js";
import {
  buildMatchRow,
  discoverProfilesForUser,
  getHydratedMatchesForUser,
  getPairMatch,
  getUserById,
  listMatchRowsForUser,
  upsertMatch
} from "./supabaseDataService.js";
import { HttpError } from "../utils/httpError.js";

export async function discoverProfiles(user, limit = 12) {
  return discoverProfilesForUser(user, limit);
}

export async function swipe({ actorId, targetId, direction }) {
  if (String(actorId) === String(targetId)) throw new HttpError(400, "You cannot swipe on yourself.");

  const [actor, target] = await Promise.all([getUserById(actorId), getUserById(targetId)]);
  if (!target || !actor) throw new HttpError(404, "User not found.");
  if ((target.blockedUsers || []).map(String).includes(String(actorId))) {
    throw new HttpError(403, "This profile is unavailable.");
  }

  const existing = (await getPairMatch(actorId, targetId)) || buildMatchRow(actorId, targetId);
  const match = {
    ...buildMatchRow(actorId, targetId, existing),
    liked_by:
      direction === "right"
        ? [...new Set([...(existing.liked_by || []), actorId])]
        : existing.liked_by || [],
    passed_by:
      direction === "left"
        ? [...new Set([...(existing.passed_by || []), actorId])]
        : existing.passed_by || []
  };

  if (direction === "right" && (existing.liked_by || []).includes(targetId)) {
    match.status = "matched";
    match.matched_at = existing.matched_at || new Date().toISOString();
  }

  const saved = await upsertMatch(match);
  const hydratedMatches = await getHydratedMatchesForUser(actorId);
  return hydratedMatches.find((item) => item._id === saved.id) || {
    _id: saved.id,
    id: saved.id,
    participants: [actor.safeProfile(), target.safeProfile()],
    likedBy: saved.liked_by || [],
    passedBy: saved.passed_by || [],
    status: saved.status,
    matchedAt: saved.matched_at,
    lastMessageAt: saved.last_message_at
  };
}

export async function getMatchesForUser(userId) {
  return getHydratedMatchesForUser(userId);
}

export async function listSwipedParticipantIds(userId) {
  const rows = await listMatchRowsForUser(userId);
  return rows.flatMap((row) => [row.participant_a, row.participant_b]).filter((id) => id !== userId);
}

export function ageFilter(preferences = {}) {
  return {
    minAge: preferences.minAge || env.MINIMUM_AGE,
    maxAge: preferences.maxAge || 45
  };
}
