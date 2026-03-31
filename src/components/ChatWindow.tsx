import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { MessageBubble } from "./MessageBubble";

interface BotEventPayload {
  bot_id: string;
  text: string;
}

export function ChatWindow() {
  const {
    activeBotId,
    bots,
    messages,
    processing,
    addMessage,
    appendToBotMessage,
    markBotDone,
    setProcessing,
  } = useChatStore();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeBot = bots.find((b) => b.id === activeBotId);
  const currentMessages = activeBotId ? (messages[activeBotId] ?? []) : [];
  const isProcessing = activeBotId ? (processing[activeBotId] ?? false) : false;

  useEffect(() => {
    const unlistenText = listen<BotEventPayload>("bot_text", (event) => {
      appendToBotMessage(event.payload.bot_id, event.payload.text);
    });
    const unlistenDone = listen<BotEventPayload>("bot_done", (event) => {
      markBotDone(event.payload.bot_id);
    });
    return () => {
      unlistenText.then((f) => f());
      unlistenDone.then((f) => f());
    };
  }, [appendToBotMessage, markBotDone]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages]);

  // Auto-focus input when switching bots
  useEffect(() => {
    inputRef.current?.focus();
  }, [activeBotId]);

  const sendMessage = async () => {
    if (!input.trim() || !activeBotId || isProcessing) return;
    const text = input.trim();
    setInput("");

    addMessage({
      id: `user-${Date.now()}`,
      botId: activeBotId,
      role: "user",
      text,
      timestamp: Date.now(),
      done: true,
    });

    setProcessing(activeBotId, true);

    try {
      await invoke("send_message", { botId: activeBotId, message: text });
    } catch (e) {
      console.error("Send failed:", e);
      setProcessing(activeBotId, false);
    }
  };

  // Empty state
  if (!activeBot) {
    return (
      <div className="flex-1 flex items-center justify-center bg-bg-primary">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-bg-sidebar flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" className="text-text-muted">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 className="text-text-primary text-lg font-medium mb-1">Chat Agent</h2>
          <p className="text-text-muted text-sm mb-5">
            Create a bot to start a conversation
          </p>
          <div className="text-text-muted/50 text-xs">
            Each bot runs its own Claude session
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Header */}
      <div className="px-5 py-2.5 bg-bg-sidebar border-b border-border flex items-center gap-3.5">
        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white text-sm font-medium shadow-lg shadow-black/20">
            {activeBot.name.charAt(0)}
          </div>
          <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-bg-sidebar bg-accent-green" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-text-primary text-[14px] font-medium">{activeBot.name}</div>
          <div className="text-[12px] mt-px">
            {isProcessing ? (
              <span className="text-accent">typing...</span>
            ) : (
              <span className="text-text-muted">online</span>
            )}
          </div>
        </div>
        {/* Header actions */}
        <div className="flex items-center gap-1">
          <button className="w-9 h-9 rounded-full hover:bg-bg-hover flex items-center justify-center transition-colors cursor-pointer">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-text-secondary">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <button className="w-9 h-9 rounded-full hover:bg-bg-hover flex items-center justify-center transition-colors cursor-pointer">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-text-secondary">
              <circle cx="12" cy="6" r="1.5" fill="currentColor" />
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              <circle cx="12" cy="18" r="1.5" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto chat-bg relative py-3">
        {currentMessages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="bg-bg-sidebar/80 backdrop-blur-sm rounded-xl px-5 py-3 text-text-secondary text-[13px] shadow-lg shadow-black/10">
              Send a message to start the conversation
            </div>
          </div>
        )}
        {currentMessages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} />
        ))}

        {/* Typing indicator */}
        {isProcessing && currentMessages[currentMessages.length - 1]?.role !== "bot" && (
          <div className="flex justify-start mb-1 animate-message-in px-4">
            <div className="bubble-in bg-bubble-in rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
              <div className="text-accent text-[12px] font-medium mb-1">Claude</div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-text-secondary typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-text-secondary typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-text-secondary typing-dot" />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="px-3 py-2.5 bg-bg-sidebar border-t border-border">
        <div className="flex items-center gap-2">
          {/* Attachment button */}
          <button className="w-9 h-9 rounded-full hover:bg-bg-hover flex items-center justify-center transition-colors cursor-pointer flex-shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-text-secondary">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {/* Input */}
          <input
            ref={inputRef}
            className="flex-1 bg-bg-input text-text-primary rounded-2xl px-4 py-2.5 outline-none placeholder-text-muted text-[13.5px] border border-white/5 input-glow transition-shadow"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Message"
            disabled={isProcessing}
          />

          {/* Send button */}
          <button
            onClick={sendMessage}
            disabled={isProcessing || !input.trim()}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer flex-shrink-0 ${
              input.trim() && !isProcessing
                ? "bg-accent hover:bg-accent/80 text-white shadow-lg shadow-accent/20 scale-100"
                : "bg-transparent text-text-muted scale-95"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="translate-x-[1px]">
              <path d="M22 2L11 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
