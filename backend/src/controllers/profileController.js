import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/httpError.js";
import { assertMinimumAge } from "../services/authService.js";
import { discoverProfiles } from "../services/matchingService.js";
import { mockImageModeration, mockSelfieVerification } from "../services/moderationService.js";
import { getUserById } from "../services/supabaseDataService.js";

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(80).optional(),
    birthDate: z.coerce.date().optional(),
    bio: z.string().max(500).optional(),
    interests: z.array(z.string().min(1).max(40)).max(12).optional(),
    photos: z.array(z.object({ url: z.string().url() })).max(9).optional(),
    location: z
      .object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180)
      })
      .optional(),
    matchPreferences: z
      .object({
        minAge: z.number().int().min(16).max(80).optional(),
        maxAge: z.number().int().min(16).max(80).optional(),
        radiusKm: z.number().int().min(1).max(500).optional(),
        interestedIn: z.array(z.enum(["women", "men", "nonbinary", "everyone"])).optional()
      })
      .optional()
  })
});

export const privacySchema = z.object({
  body: z.object({
    visibility: z.enum(["everyone", "matches", "hidden"]).optional(),
    showDistance: z.boolean().optional(),
    showAge: z.boolean().optional()
  })
});

export const selfieSchema = z.object({
  body: z.object({ selfieUrl: z.string().url() })
});

export const blockSchema = z.object({
  params: z.object({ userId: z.string().min(12) })
});

export const discoverSchema = z.object({
  query: z.object({ limit: z.coerce.number().int().min(1).max(25).default(12) })
});

export const getMyProfile = asyncHandler(async (req, res) => {
  res.json({ user: req.user.safeProfile() });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const payload = req.validated.body;
  if (payload.photos) {
    const moderatedPhotos = await Promise.all(
      payload.photos.map(async (photo) => ({
        url: photo.url,
        moderationStatus: (await mockImageModeration(photo.url)).status
      }))
    );
    req.user.photos = moderatedPhotos;
  }

  if (payload.location) {
    req.user.location = {
      type: "Point",
      coordinates: [payload.location.longitude, payload.location.latitude]
    };
  }

  if (payload.birthDate) {
    assertMinimumAge(payload.birthDate);
    req.user.birthDate = payload.birthDate;
  }

  ["name", "bio", "interests", "matchPreferences"].forEach((field) => {
    if (payload[field] !== undefined) req.user[field] = payload[field];
  });

  await req.user.save();
  res.json({ user: req.user.safeProfile() });
});

export const updatePrivacy = asyncHandler(async (req, res) => {
  req.user.privacy = { ...req.user.privacy.toObject?.(), ...req.validated.body };
  await req.user.save();
  res.json({ privacy: req.user.privacy });
});

export const verifySelfie = asyncHandler(async (req, res) => {
  const result = await mockSelfieVerification(req.validated.body.selfieUrl);
  req.user.verification = {
    selfieUrl: req.validated.body.selfieUrl,
    status: result.status,
    score: result.score
  };
  await req.user.save();
  res.json({ verification: req.user.verification });
});

export const blockUser = asyncHandler(async (req, res) => {
  const target = await getUserById(req.validated.params.userId);
  if (!target) throw new HttpError(404, "User not found.");
  req.user.blockedUsers = [...new Set([...(req.user.blockedUsers || []), target._id])];
  await req.user.save();
  res.status(204).send();
});

export const discover = asyncHandler(async (req, res) => {
  const profiles = await discoverProfiles(req.user, req.validated.query.limit);
  res.json({ profiles });
});

export const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new HttpError(400, "Photo file required.");
  }

  // Convert file to base64 URL for now (in production, use cloud storage like S3)
  const base64 = req.file.buffer.toString("base64");
  const photoUrl = `data:${req.file.mimetype};base64,${base64}`;

  const photo = {
    url: photoUrl,
    moderationStatus: "approved"
  };

  req.user.photos = [...(req.user.photos || []), photo];
  if (req.user.photos.length > 9) {
    req.user.photos = req.user.photos.slice(0, 9);
  }

  await req.user.save();
  res.json({ photo });
});

export const removePhoto = asyncHandler(async (req, res) => {
  const { photoUrl } = req.validated.body;
  if (!photoUrl) {
    throw new HttpError(400, "Photo URL required.");
  }

  req.user.photos = (req.user.photos || []).filter((p) => p.url !== photoUrl);
  await req.user.save();
  res.json({ success: true });
});

export const removePhotoSchema = z.object({
  body: z.object({ photoUrl: z.string() })
});
