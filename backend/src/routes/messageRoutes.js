import { Router } from "express";
import { authenticate, requireAgeVerified } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  getMatchMessages,
  matchMessagesSchema,
  sendMatchMessage,
  sendMessageSchema
} from "../controllers/messageController.js";

export const messageRoutes = Router();

messageRoutes.use(authenticate, requireAgeVerified);
messageRoutes.get("/matches/:matchId", validate(matchMessagesSchema), getMatchMessages);
messageRoutes.post("/matches/:matchId", validate(sendMessageSchema), sendMatchMessage);
