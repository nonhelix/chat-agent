import { create } from "zustand";
import type { BotInfo, Message } from "../types";

interface ChatStore {
  bots: BotInfo[];
  messages: Record<string, Message[]>;
  activeBotId: string | null;
  processing: Record<string, boolean>;

  addBot: (bot: BotInfo) => void;
  removeBot: (botId: string) => void;
  setActiveBot: (botId: string) => void;
  addMessage: (msg: Message) => void;
  appendToBotMessage: (botId: string, text: string) => void;
  markBotDone: (botId: string) => void;
  setProcessing: (botId: string, val: boolean) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  bots: [],
  messages: {},
  activeBotId: null,
  processing: {},

  addBot: (bot) =>
    set((s) => ({
      bots: [...s.bots, bot],
      messages: { ...s.messages, [bot.id]: [] },
      activeBotId: bot.id,
    })),

  removeBot: (botId) =>
    set((s) => {
      const bots = s.bots.filter((b) => b.id !== botId);
      const messages = { ...s.messages };
      delete messages[botId];
      const processing = { ...s.processing };
      delete processing[botId];
      return { bots, messages, processing, activeBotId: bots[0]?.id ?? null };
    }),

  setActiveBot: (botId) => set({ activeBotId: botId }),

  addMessage: (msg) =>
    set((s) => ({
      messages: {
        ...s.messages,
        [msg.botId]: [...(s.messages[msg.botId] ?? []), msg],
      },
    })),

  appendToBotMessage: (botId, text) =>
    set((s) => {
      const msgs = s.messages[botId] ?? [];
      const last = msgs[msgs.length - 1];
      if (last && last.role === "bot" && !last.done) {
        const updated = [...msgs];
        updated[updated.length - 1] = { ...last, text: last.text + text };
        return { messages: { ...s.messages, [botId]: updated } };
      }
      return {
        messages: {
          ...s.messages,
          [botId]: [
            ...msgs,
            {
              id: `bot-${Date.now()}`,
              botId,
              role: "bot" as const,
              text,
              timestamp: Date.now(),
              done: false,
            },
          ],
        },
      };
    }),

  markBotDone: (botId) =>
    set((s) => {
      const msgs = s.messages[botId] ?? [];
      const last = msgs[msgs.length - 1];
      if (last && last.role === "bot" && !last.done) {
        const updated = [...msgs];
        updated[updated.length - 1] = { ...last, done: true };
        return {
          messages: { ...s.messages, [botId]: updated },
          processing: { ...s.processing, [botId]: false },
        };
      }
      return { processing: { ...s.processing, [botId]: false } };
    }),

  setProcessing: (botId, val) =>
    set((s) => ({
      processing: { ...s.processing, [botId]: val },
    })),
}));
