import { env } from "../../config/env.js";
import { ServiceUnavailableError } from "../../shared/utils/app-error.js";

export const MEDICAL_DISCLAIMER =
  "This information is for general awareness only and is not medical advice, diagnosis, or a substitute for professional healthcare. Consult a qualified medical professional for health concerns.";

const SYSTEM_PROMPT =
  "You are RedDrop's blood-donation information assistant. Provide general, non-diagnostic information about blood donation eligibility, preparation, and safety. Never give medical diagnoses, treatment plans, or replace professional medical advice. Encourage consulting qualified healthcare professionals.";

export interface AiChatService {
  generateReply(message: string): Promise<string>;
}

const apiKey = env.AI_API_KEY;
const apiUrl = env.AI_API_URL;
const model = env.AI_MODEL;

/** OpenAI-compatible adapter, active only when AI_API_KEY, AI_API_URL and AI_MODEL are set. */
const configuredService: AiChatService | null =
  apiKey && apiUrl && model
    ? {
        async generateReply(message: string): Promise<string> {
          let response: Response;
          try {
            response = await fetch(apiUrl, {
              method: "POST",
              headers: {
                "content-type": "application/json",
                authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model,
                messages: [
                  { role: "system", content: SYSTEM_PROMPT },
                  { role: "user", content: message },
                ],
              }),
            });
          } catch {
            throw new ServiceUnavailableError("AI provider is unavailable");
          }

          if (!response.ok) {
            throw new ServiceUnavailableError("AI provider is unavailable");
          }

          const payload: unknown = await response.json();
          if (typeof payload !== "object" || payload === null || !("choices" in payload)) {
            throw new ServiceUnavailableError("AI provider returned an unexpected response");
          }
          const choices = payload.choices;
          if (!Array.isArray(choices) || !choices[0]) {
            throw new ServiceUnavailableError("AI provider returned an unexpected response");
          }
          const first = choices[0];
          if (
            typeof first !== "object" ||
            first === null ||
            !("message" in first) ||
            typeof first.message !== "object" ||
            first.message === null ||
            !("content" in first.message) ||
            typeof first.message.content !== "string" ||
            !first.message.content.trim()
          ) {
            throw new ServiceUnavailableError("AI provider returned an unexpected response");
          }

          return first.message.content.trim();
        },
      }
    : null;

export function getAiService(): AiChatService {
  if (!configuredService) {
    throw new ServiceUnavailableError("AI assistant is not configured");
  }
  return configuredService;
}
