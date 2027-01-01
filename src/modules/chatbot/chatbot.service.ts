import {
  getAiService,
  MEDICAL_DISCLAIMER,
} from "../../services/ai/ai.service.js";
import type { ChatbotResponse } from "./chatbot.types.js";
import { chatMessageSchema } from "./chatbot.validation.js";

export async function sendMessage(body: unknown): Promise<ChatbotResponse> {
  const { message } = chatMessageSchema.parse(body);
  const aiService = getAiService();
  const reply = await aiService.generateReply(message);
  return { reply, disclaimer: MEDICAL_DISCLAIMER };
}
