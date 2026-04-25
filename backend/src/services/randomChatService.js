import { createRandomSession, getRandomSessionForParticipant, updateRandomSession } from "./supabaseDataService.js";

const waitingSockets = [];
const TEN_MINUTES = 10 * 60 * 1000;

function removeSocket(socketId) {
  const index = waitingSockets.findIndex((entry) => entry.socketId === socketId);
  if (index >= 0) waitingSockets.splice(index, 1);
}

function handleFor(index) {
  return index === 0 ? "Stranger A" : "Stranger B";
}

export async function joinRandomQueue(user, socket) {
  removeSocket(socket.id);

  const partnerIndex = waitingSockets.findIndex((entry) => String(entry.user._id) !== String(user._id));
  if (partnerIndex === -1) {
    waitingSockets.push({ user, socketId: socket.id });
    return { queued: true };
  }

  const [partner] = waitingSockets.splice(partnerIndex, 1);
  const session = await createRandomSession({
    participantA: user._id,
    participantB: partner.user._id,
    anonymousHandles: {
      [String(user._id)]: handleFor(0),
      [String(partner.user._id)]: handleFor(1)
    },
    expiresAt: new Date(Date.now() + TEN_MINUTES).toISOString()
  });

  return {
    queued: false,
    partnerSocketId: partner.socketId,
    session
  };
}

export function leaveRandomQueue(socketId) {
  removeSocket(socketId);
}

export async function requestReveal(sessionId, userId) {
  const session = await getRandomSessionForParticipant(sessionId, userId);
  if (!session) return null;

  const revealRequestedBy = [...new Set([...(session.reveal_requested_by || []), userId])];
  const revealConsentedBy = [...new Set([...(session.reveal_consented_by || []), userId])];

  return updateRandomSession(sessionId, {
    reveal_requested_by: revealRequestedBy,
    reveal_consented_by: revealConsentedBy,
    identity_revealed: revealConsentedBy.length >= 2
  });
}

export async function endRandomSession(sessionId, status = "ended") {
  return updateRandomSession(sessionId, { status });
}
