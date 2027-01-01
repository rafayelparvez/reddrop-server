import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { requireAnyRole } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import * as chatbotController from "./chatbot.controller.js";
import { chatMessageSchema } from "./chatbot.validation.js";

export const chatbotRoutes = Router();

chatbotRoutes.post(
  "/message",
  requireAuth,
  requireAnyRole,
  validate({ body: chatMessageSchema }),
  chatbotController.message,
);
