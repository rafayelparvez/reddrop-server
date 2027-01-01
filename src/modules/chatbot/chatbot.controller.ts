import type { RequestHandler } from "express";
import { sendSuccess } from "../../shared/utils/api-response.js";
import * as chatbotService from "./chatbot.service.js";

export const message: RequestHandler = async (req, res) => {
  const result = await chatbotService.sendMessage(req.body);
  sendSuccess(res, "Chatbot response generated", result);
};
