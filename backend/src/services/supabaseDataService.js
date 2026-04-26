import { env } from "../config/env.js";
import { supabaseAdmin, unwrap, buildPairKey } from "../lib/supabase.js";
import { HttpError } from "../utils/httpError.js";

const DEFAULT_PRIVACY = {
  visibility: "everyone",
  showDistance: true,
  showAge: true
};

const DEFAULT_VERIFICATION = {
  selfieUrl: null,
  status: "unverified",
  score: 0
};

const DEFAULT_MATCH_PREFERENCES = {
  minAge: env.MINIMUM_AGE,
  maxAge: 45,
  radiusKm: 50,
  interestedIn: ["everyone"]
};

function dedupe(items) {
  return [...new Set(items.filter(Boolean))];
}

function calculateAgeFromDate(birthDate) {
  if (!birthDate) return null;
  const date = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const monthDelta = today.getMonth() - date.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < date.getDate())) age -= 1;
  return age;
}

function sanitizeUserRow(row) {
  if (!row) return null;

  const user = {
    _id: row.id,
    id: row.id,
    email: row.email,
    phone: row.phone,
    googleId: row.google_id,
    role: row.role || "user",
    status: row.status || "active",
    name: row.name,
    birthDate: row.birth_date,
    bio: row.bio || "",
    interests: row.interests || [],
    photos: row.photos || [],
    location:
      row.location_lat == null || row.location_lng == null
        ? { type: "Point", coordinates: [0, 0] }
        : { type: "Point", coordinates: [row.location_lng, row.location_lat] },
    verification: row.verification || { ...DEFAULT_VERIFICATION },
    privacy: row.privacy || { ...DEFAULT_PRIVACY },
    matchPreferences: row.match_preferences || { ...DEFAULT_MATCH_PREFERENCES },
    blockedUsers: row.blocked_user_ids || [],
    firebaseDeviceTokens: row.device_tokens || [],
    lastActiveAt: row.last_active_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    age: calculateAgeFromDate(row.birth_date)
  };

  return user;
}

function userToRow(user) {
  return {
    id: user._id || user.id,
    email: user.email || null,
    phone: user.phone || null,
    google_id: user.googleId || null,
    role: user.role || "user",
    status: user.status || "active",
    name: user.name || null,
    birth_date: user.birthDate || null,
    bio: user.bio || "",
    interests: user.interests || [],
    photos: user.photos || [],
    location_lat: user.location?.coordinates?.[1] ?? null,
    location_lng: user.location?.coordinates?.[0] ?? null,
    verification: user.verification || { ...DEFAULT_VERIFICATION },
    privacy: user.privacy || { ...DEFAULT_PRIVACY },
    match_preferences: user.matchPreferences || { ...DEFAULT_MATCH_PREFERENCES },
    blocked_user_ids: user.blockedUsers || [],
    device_tokens: user.firebaseDeviceTokens || [],
    last_active_at: user.lastActiveAt || new Date().toISOString()
  };
}

function safeProfile(user) {
  const profile = { ...user };
  delete profile.firebaseDeviceTokens;
  return profile;
}

export class UserRecord {
  constructor(row) {
    Object.assign(this, sanitizeUserRow(row));
  }

  safeProfile() {
    return safeProfile(this.toObject());
  }

  toObject() {
    return {
      _id: this._id,
      id: this.id,
      email: this.email,
      phone: this.phone,
      googleId: this.googleId,
      role: this.role,
      status: this.status,
      name: this.name,
      birthDate: this.birthDate,
      bio: this.bio,
      interests: [...(this.interests || [])],
      photos: [...(this.photos || [])],
      location: this.location,
      verification: this.verification,
      privacy: this.privacy,
      matchPreferences: this.matchPreferences,
      blockedUsers: [...(this.blockedUsers || [])],
      firebaseDeviceTokens: [...(this.firebaseDeviceTokens || [])],
      lastActiveAt: this.lastActiveAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      age: calculateAgeFromDate(this.birthDate)
    };
  }

  async save() {
    const saved = await saveUser(this.toObject());
    Object.assign(this, saved.toObject());
    return this;
  }
}

function mapMatch(row, participants = []) {
  return {
    _id: row.id,
    id: row.id,
    participants: participants.length ? participants : [row.participant_a, row.participant_b],
    likedBy: row.liked_by || [],
    passedBy: row.passed_by || [],
    status: row.status,
    matchedAt: row.matched_at,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapMessage(row) {
  return {
    _id: row.id,
    id: row.id,
    conversationType: row.conversation_type,
    match: row.match_id,
    randomSession: row.random_session_id,
    sender: row.sender_id,
    receiver: row.receiver_id,
    type: row.type,
    encryptedPayload: row.encrypted_payload,
    encryption: row.encryption,
    mediaUrl: row.media_url,
    moderationFlags: row.moderation_flags || [],
    status: row.status,
    deliveredAt: row.delivered_at,
    seenAt: row.seen_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapRandomSession(row, participants = []) {
  return {
    _id: row.id,
    id: row.id,
    participants: participants.length ? participants : [row.participant_a, row.participant_b],
    anonymousHandles: row.anonymous_handles || {},
    revealRequestedBy: row.reveal_requested_by || [],
    revealConsentedBy: row.reveal_consented_by || [],
    identityRevealed: Boolean(row.identity_revealed),
    status: row.status,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapReport(row, relations = {}) {
  return {
    _id: row.id,
    id: row.id,
    reporter: relations.reporter || row.reporter_id,
    targetUser: relations.targetUser || row.target_user_id,
    targetMessage: row.target_message_id,
    reason: row.reason,
    details: row.details,
    status: row.status,
    action: row.action,
    reviewedBy: row.reviewed_by,
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function fetchProfileRowsByIds(ids) {
  const uniqueIds = dedupe(ids);
  if (!uniqueIds.length) return [];
  const { withSupabaseRetry } = await import("../lib/supabase.js");
  return unwrap(await withSupabaseRetry(() => supabaseAdmin.from("profiles").select("*").in("id", uniqueIds)), "Failed to load users.");
}

async function fetchProfileMap(ids) {
  const rows = await fetchProfileRowsByIds(ids);
  return new Map(rows.map((row) => [row.id, new UserRecord(row)]));
}

export async function ensureProfileForAuthUser(authUser, extra = {}) {
  let existing = await getUserById(authUser.id);
  if (existing) return existing;

  const { withSupabaseRetry } = await import("../lib/supabase.js");
  const metadata = authUser.user_metadata || {};
  const payload = {
    id: authUser.id,
    email: authUser.email || extra.email || null,
    phone: authUser.phone || extra.phone || null,
    google_id: metadata.provider_id || extra.googleId || null,
    name: extra.name || metadata.name || metadata.full_name || authUser.email?.split("@")[0] || `Member ${authUser.id.slice(0, 6)}`,
    birth_date: extra.birthDate || null,
    bio: extra.bio || "",
    interests: extra.interests || [],
    photos: extra.photos || [],
    verification: extra.verification || { ...DEFAULT_VERIFICATION },
    privacy: extra.privacy || { ...DEFAULT_PRIVACY },
    match_preferences: extra.matchPreferences || { ...DEFAULT_MATCH_PREFERENCES },
    blocked_user_ids: [],
    device_tokens: [],
    role: extra.role || "user",
    status: extra.status || "active",
    last_active_at: new Date().toISOString()
  };

  const inserted = unwrap(
    await withSupabaseRetry(() => supabaseAdmin.from("profiles").insert(payload).select("*").single()),
    "Failed to create profile."
  );
  return new UserRecord(inserted);
}

export async function getUserById(id) {
  if (!id) return null;
  const { withSupabaseRetry } = await import("../lib/supabase.js");
  const result = await withSupabaseRetry(() => supabaseAdmin.from("profiles").select("*").eq("id", id).maybeSingle());
  if (result.error) throw new HttpError(500, result.error.message);
  return result.data ? new UserRecord(result.data) : null;
}

export async function getUserByEmail(email) {
  if (!email) return null;
  const { withSupabaseRetry } = await import("../lib/supabase.js");
  const result = await withSupabaseRetry(() =>
    supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle()
  );
  if (result.error) throw new HttpError(500, result.error.message);
  return result.data ? new UserRecord(result.data) : null;
}

export async function saveUser(user) {
  const row = userToRow(user);
  const { withSupabaseRetry } = await import("../lib/supabase.js");
  const saved = unwrap(
    await withSupabaseRetry(() => supabaseAdmin.from("profiles").upsert(row, { onConflict: "id" }).select("*").single()),
    "Failed to save user."
  );
  return new UserRecord(saved);
}

export async function listUsers({ status, limit = 100 } = {}) {
  let query = supabaseAdmin.from("profiles").select("*").order("created_at", { ascending: false }).limit(limit);
  if (status) query = query.eq("status", status);
  const rows = unwrap(await query, "Failed to list users.");
  return rows.map((row) => new UserRecord(row));
}

export async function countUsers(filter = {}) {
  let query = supabaseAdmin.from("profiles").select("id", { count: "exact", head: true });
  if (filter.status) query = query.eq("status", filter.status);
  const result = await query;
  if (result.error) throw new HttpError(500, result.error.message);
  return result.count || 0;
}

export async function updateUserStatus(userId, status) {
  const row = unwrap(
    await supabaseAdmin.from("profiles").update({ status }).eq("id", userId).select("*").maybeSingle(),
    "Failed to update user status."
  );
  if (!row) return null;
  return new UserRecord(row);
}

export async function createReport(payload) {
  const row = unwrap(
    await supabaseAdmin
      .from("reports")
      .insert({
        reporter_id: payload.reporter,
        target_user_id: payload.targetUser,
        target_message_id: payload.targetMessage || null,
        reason: payload.reason,
        details: payload.details || null
      })
      .select("*")
      .single(),
    "Failed to create report."
  );
  return mapReport(row);
}

export async function countReports(filter = {}) {
  let query = supabaseAdmin.from("reports").select("id", { count: "exact", head: true });
  if (filter.status) query = query.eq("status", filter.status);
  const result = await query;
  if (result.error) throw new HttpError(500, result.error.message);
  return result.count || 0;
}

export async function listReports(limit = 100) {
  const rows = unwrap(
    await supabaseAdmin.from("reports").select("*").order("created_at", { ascending: false }).limit(limit),
    "Failed to load reports."
  );
  const userIds = dedupe(rows.flatMap((row) => [row.reporter_id, row.target_user_id]));
  const userMap = await fetchProfileMap(userIds);

  return rows.map((row) =>
    mapReport(row, {
      reporter: userMap.get(row.reporter_id)?.safeProfile(),
      targetUser: userMap.get(row.target_user_id)?.safeProfile()
    })
  );
}

export async function getReportById(id) {
  const result = await supabaseAdmin.from("reports").select("*").eq("id", id).maybeSingle();
  if (result.error) throw new HttpError(500, result.error.message);
  return result.data ? mapReport(result.data) : null;
}

export async function updateReport(id, updates) {
  const row = unwrap(
    await supabaseAdmin.from("reports").update(updates).eq("id", id).select("*").maybeSingle(),
    "Failed to update report."
  );
  return row ? mapReport(row) : null;
}

export async function countMatches(filter = {}) {
  let query = supabaseAdmin.from("matches").select("id", { count: "exact", head: true });
  if (filter.status) query = query.eq("status", filter.status);
  const result = await query;
  if (result.error) throw new HttpError(500, result.error.message);
  return result.count || 0;
}

async function fetchMatchesForUserRows(userId) {
  const [asFirst, asSecond] = await Promise.all([
    unwrap(await supabaseAdmin.from("matches").select("*").eq("participant_a", userId), "Failed to load matches."),
    unwrap(await supabaseAdmin.from("matches").select("*").eq("participant_b", userId), "Failed to load matches.")
  ]);
  const map = new Map();
  [...asFirst, ...asSecond].forEach((row) => map.set(row.id, row));
  return [...map.values()];
}

export async function listMatchRowsForUser(userId) {
  return fetchMatchesForUserRows(userId);
}

export async function getPairMatch(actorId, targetId) {
  const [forward, reverse] = await Promise.all([
    supabaseAdmin
      .from("matches")
      .select("*")
      .eq("participant_a", actorId)
      .eq("participant_b", targetId)
      .maybeSingle(),
    supabaseAdmin
      .from("matches")
      .select("*")
      .eq("participant_a", targetId)
      .eq("participant_b", actorId)
      .maybeSingle()
  ]);

  if (forward.error) throw new HttpError(500, forward.error.message);
  if (reverse.error) throw new HttpError(500, reverse.error.message);
  return forward.data || reverse.data || null;
}

export async function upsertMatch(row) {
  const saved = unwrap(
    await supabaseAdmin.from("matches").upsert(row, { onConflict: "pair_key" }).select("*").single(),
    "Failed to save match."
  );
  return saved;
}

export async function getHydratedMatchesForUser(userId) {
  const rows = (await fetchMatchesForUserRows(userId))
    .filter((row) => row.status === "matched")
    .sort((left, right) => {
      const leftTime = new Date(left.last_message_at || left.matched_at || left.created_at).getTime();
      const rightTime = new Date(right.last_message_at || right.matched_at || right.created_at).getTime();
      return rightTime - leftTime;
    });

  const userMap = await fetchProfileMap(dedupe(rows.flatMap((row) => [row.participant_a, row.participant_b])));
  return rows.map((row) =>
    mapMatch(row, [userMap.get(row.participant_a)?.safeProfile(), userMap.get(row.participant_b)?.safeProfile()].filter(Boolean))
  );
}

export async function getMatchForParticipant(matchId, userId) {
  const result = await supabaseAdmin.from("matches").select("*").eq("id", matchId).maybeSingle();
  if (result.error) throw new HttpError(500, result.error.message);
  if (!result.data) return null;
  const row = result.data;
  if (![row.participant_a, row.participant_b].includes(userId) || row.status !== "matched") return null;
  return row;
}

export async function listMessagesForMatch(matchId, limit = 50) {
  const rows = unwrap(
    await supabaseAdmin
      .from("messages")
      .select("*")
      .eq("match_id", matchId)
      .order("created_at", { ascending: false })
      .limit(limit),
    "Failed to load messages."
  );
  return rows.reverse().map(mapMessage);
}

export async function createMessage(payload) {
  const row = unwrap(
    await supabaseAdmin
      .from("messages")
      .insert({
        conversation_type: payload.conversationType,
        match_id: payload.match || null,
        random_session_id: payload.randomSession || null,
        sender_id: payload.sender,
        receiver_id: payload.receiver || null,
        type: payload.type || "text",
        encrypted_payload: payload.encryptedPayload,
        encryption: payload.encryption,
        media_url: payload.mediaUrl || null,
        moderation_flags: payload.moderationFlags || [],
        status: payload.status || "sent"
      })
      .select("*")
      .single(),
    "Failed to create message."
  );
  return mapMessage(row);
}

export async function countMessages() {
  const result = await supabaseAdmin.from("messages").select("id", { count: "exact", head: true });
  if (result.error) throw new HttpError(500, result.error.message);
  return result.count || 0;
}

export async function markMessageSeen(messageId, receiverId) {
  const row = unwrap(
    await supabaseAdmin
      .from("messages")
      .update({ status: "seen", seen_at: new Date().toISOString() })
      .eq("id", messageId)
      .eq("receiver_id", receiverId)
      .select("*")
      .maybeSingle(),
    "Failed to update message."
  );
  return row ? mapMessage(row) : null;
}

export async function getMessageById(messageId) {
  const result = await supabaseAdmin.from("messages").select("*").eq("id", messageId).maybeSingle();
  if (result.error) throw new HttpError(500, result.error.message);
  return result.data ? mapMessage(result.data) : null;
}

export async function getActiveRandomSessionForUser(userId) {
  const rows = await Promise.all([
    supabaseAdmin.from("random_sessions").select("*").eq("participant_a", userId).eq("status", "active"),
    supabaseAdmin.from("random_sessions").select("*").eq("participant_b", userId).eq("status", "active")
  ]);

  const items = rows.flatMap((result) => {
    if (result.error) throw new HttpError(500, result.error.message);
    return result.data || [];
  });

  const active = items.find((row) => new Date(row.expires_at) > new Date());
  if (!active) return null;

  const userMap = await fetchProfileMap([active.participant_a, active.participant_b]);
  return mapRandomSession(active, [userMap.get(active.participant_a)?.safeProfile(), userMap.get(active.participant_b)?.safeProfile()]);
}

export async function getRandomSessionForParticipant(sessionId, userId) {
  const result = await supabaseAdmin.from("random_sessions").select("*").eq("id", sessionId).maybeSingle();
  if (result.error) throw new HttpError(500, result.error.message);
  if (!result.data) return null;
  const row = result.data;
  if (![row.participant_a, row.participant_b].includes(userId) || row.status !== "active") return null;
  return row;
}

export async function createRandomSession(payload) {
  const row = unwrap(
    await supabaseAdmin
      .from("random_sessions")
      .insert({
        participant_a: payload.participantA,
        participant_b: payload.participantB,
        anonymous_handles: payload.anonymousHandles,
        reveal_requested_by: payload.revealRequestedBy || [],
        reveal_consented_by: payload.revealConsentedBy || [],
        identity_revealed: Boolean(payload.identityRevealed),
        status: payload.status || "active",
        expires_at: payload.expiresAt
      })
      .select("*")
      .single(),
    "Failed to create random session."
  );
  return mapRandomSession(row);
}

export async function updateRandomSession(sessionId, updates) {
  const row = unwrap(
    await supabaseAdmin.from("random_sessions").update(updates).eq("id", sessionId).select("*").maybeSingle(),
    "Failed to update random session."
  );
  if (!row) return null;
  const userMap = await fetchProfileMap([row.participant_a, row.participant_b]);
  return mapRandomSession(row, [userMap.get(row.participant_a)?.safeProfile(), userMap.get(row.participant_b)?.safeProfile()]);
}

export async function discoverProfilesForUser(user, limit = 12) {
  const matchRows = await fetchMatchesForUserRows(user._id);
  const excludedIds = new Set([String(user._id), ...(user.blockedUsers || []).map(String)]);

  matchRows.forEach((match) => {
    excludedIds.add(String(match.participant_a));
    excludedIds.add(String(match.participant_b));
  });

  const rows = unwrap(await supabaseAdmin.from("profiles").select("*").eq("status", "active"), "Failed to discover profiles.");
  const candidates = rows
    .filter((row) => !excludedIds.has(String(row.id)))
    .filter((row) => (row.privacy?.visibility || "everyone") === "everyone")
    .filter((row) => {
      if (!row.birth_date) return false;
      const age = calculateAgeFromDate(row.birth_date);
      const minAge = user.matchPreferences?.minAge || env.MINIMUM_AGE;
      const maxAge = user.matchPreferences?.maxAge || 45;
      return age >= minAge && age <= maxAge;
    })
    .map((row) => {
      const sharedInterests = (row.interests || []).filter((interest) => (user.interests || []).includes(interest));
      return { user: new UserRecord(row), score: sharedInterests.length };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);

  return candidates.map(({ user: candidate, score }) => ({
    ...candidate.safeProfile(),
    compatibilityScore: score
  }));
}

export function buildMatchRow(actorId, targetId, row = {}) {
  return {
    id: row.id,
    pair_key: buildPairKey(actorId, targetId),
    participant_a: actorId,
    participant_b: targetId,
    liked_by: row.liked_by || [],
    passed_by: row.passed_by || [],
    status: row.status || "pending",
    matched_at: row.matched_at || null,
    last_message_at: row.last_message_at || null
  };
}
