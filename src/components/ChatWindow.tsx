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

  const activeBot = bots.find((b) => b.id === activeBotId);
  const currentMessages = activeBotId ? (messages[activeBotId] ?? []) : [];
  const isProcessing = activeBotId ? (processing[activeBotId] ?? false) : false;

  // Listen to bot events
  useEffect(() => {
    const unlistenText = listen<BotEventPayload>("bot_text", (event) => {
      const { bot_id, text } = event.payload;
      appendToBotMessage(bot_id, text);
    });
    const unlistenDone = listen<BotEventPayload>("bot_done", (event) => {
      markBotDone(event.payload.bot_id);
    });

    return () => {
      unlistenText.then((f) => f());
      unlistenDone.then((f) => f());
    };
  }, [appendToBotMessage, markBotDone]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages]);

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

  if (!activeBot) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-800 text-gray-400">
        <div className="text-center">
          <div className="text-6xl mb-4 opacity-20 font-mono">{">"}_</div>
          <div className="text-lg">Click "New Bot" to start</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-800">
      {/* Header */}
      <div className="px-6 py-4 bg-gray-900 border-b border-gray-700 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-sm text-white">
          B
        </div>
        <div>
          <div className="text-white font-semibold">{activeBot.name}</div>
          <div className="text-xs text-green-400">
            {isProcessing ? "thinking..." : "ready"}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6">
        {currentMessages.length === 0 && (
          <div className="text-gray-500 text-center mt-20">
            Send a message to start chatting with {activeBot.name}
          </div>
        )}
        {currentMessages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} />
        ))}
        {isProcessing &&
          currentMessages[currentMessages.length - 1]?.role !== "bot" && (
            <div className="flex justify-start mb-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs text-white mr-2 flex-shrink-0">
                B
              </div>
              <div className="bg-gray-700 text-gray-400 rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm">
                Thinking...
                <span className="inline-block w-2 h-4 bg-blue-400 animate-pulse ml-1 align-text-bottom" />
              </div>
            </div>
          )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-gray-900 border-t border-gray-700">
        <div className="flex gap-3">
          <input
            className="flex-1 bg-gray-700 text-white rounded-xl px-4 py-3 outline-none placeholder-gray-400 border border-gray-600 focus:border-blue-500 disabled:opacity-50"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={
              isProcessing
                ? "Waiting for response..."
                : `Message ${activeBot.name}...`
            }
            disabled={isProcessing}
          />
          <button
            onClick={sendMessage}
            disabled={isProcessing || !input.trim()}
            className="px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 text-white rounded-xl cursor-pointer"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
