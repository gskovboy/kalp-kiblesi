import { GeminiService, ChatMessage } from './geminiService';

export type { ChatMessage };

/**
 * Backwards-compatible delegate forwarding AI chat requests to GeminiService.
 */
export const NewellService = {
  chat(messages: ChatMessage[]): Promise<string> {
    return GeminiService.chat(messages);
  },
};
