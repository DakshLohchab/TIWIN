import mongoose from "mongoose";
import { Match } from "../models/Match.js";
import { User } from "../models/User.js";
import { HttpError } from "../utils/httpError.js";
import { env } from "../config/env.js";

function ageFilter(preferences) {
  const now = new Date();
  const maxBirthDate = new Date(now.getFullYear() - (preferences?.minAge || env.MINIMUM_AGE), now.getMonth(), now.getDate());
  const minBirthDate = new Date(now.getFullYear() - (preferences?.maxAge || 45), now.getMonth(), now.getDate());
  return { $gte: minBirthDate, $lte: maxBirthDate };
}

export async function discoverProfiles(user, limit = 12) {
  const swipedMatches = await Match.find({ participants: user._id }).select("participants").lean();
  const excludedIds = new Set([String(user._id), ...user.blockedUsers.map(String)]);

  swipedMatches.forEach((match) => {
    match.participants.forEach((participant) => excludedIds.add(String(participant)));
  });

  const query = {
    _id: { $nin: [...excludedIds].map((id) => new mongoose.Types.ObjectId(id)) },
    status: "active",
    "privacy.visibility": "everyone",
    birthDate: ageFilter(user.matchPreferences)
  };

  if (user.location?.coordinates?.some(Boolean)) {
    query.location = {
      $near: {
        $geometry: user.location,
        $maxDistance: (user.matchPreferences?.radiusKm || 50) * 1000
      }
    };
  }

  const candidates = await User.find(query).limit(limit * 2);
  return candidates
    .map((candidate) => {
      const sharedInterests = candidate.interests.filter((interest) => user.interests.includes(interest));
      return { candidate, score: sharedInterests.length };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ candidate, score }) => ({ ...candidate.safeProfile(), compatibilityScore: score }));
}

export async function swipe({ actorId, targetId, direction }) {
  if (String(actorId) === String(targetId)) throw new HttpError(400, "You cannot swipe on yourself.");

  const [actor, target] = await Promise.all([User.findById(actorId), User.findById(targetId)]);
  if (!target || !actor) throw new HttpError(404, "User not found.");
  if (target.blockedUsers.map(String).includes(String(actorId))) {
    throw new HttpError(403, "This profile is unavailable.");
  }

  const update =
    direction === "right"
      ? { $addToSet: { likedBy: actorId }, $setOnInsert: { participants: [actorId, targetId] } }
      : { $addToSet: { passedBy: actorId }, $setOnInsert: { participants: [actorId, targetId] } };

  let match = await Match.findOneAndUpdate(
    { participants: { $all: [actorId, targetId], $size: 2 } },
    update,
    { new: true, upsert: true }
  );

  if (direction === "right" && match.likedBy.map(String).includes(String(targetId))) {
    match.status = "matched";
    match.matchedAt = match.matchedAt || new Date();
    await match.save();
  }

  return match.populate("participants", "name photos verification interests");
}

export async function getMatchesForUser(userId) {
  return Match.find({ participants: userId, status: "matched" })
    .populate("participants", "name photos verification lastActiveAt")
    .sort({ lastMessageAt: -1, matchedAt: -1 });
}
