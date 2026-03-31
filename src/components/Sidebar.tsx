import { invoke } from "@tauri-apps/api/core";
import { useChatStore } from "../store/useChatStore";
import type { BotInfo } from "../types";

const BOT_COLORS = [
  "from-blue-500 to-cyan-400",
  "from-violet-500 to-purple-400",
  "from-emerald-500 to-teal-400",
  "from-rose-500 to-pink-400",
  "from-amber-500 to-orange-400",
];

export function Sidebar() {
  const { bots, activeBotId, messages, processing, setActiveBot, addBot, removeBot } =
    useChatStore();

  const handleNewBot = async () => {
    const name = `Claude-${bots.length + 1}`;
    const id = `bot-${Date.now()}`;
    try {
      const info = await invoke<BotInfo>("create_bot", {
        botId: id,
        botName: name,
      });
      addBot(info);
    } catch (e) {
      alert(`Failed to create bot: ${e}`);
    }
  };

  const handleRemove = async (e: React.MouseEvent, botId: string) => {
    e.stopPropagation();
    try {
      await invoke("remove_bot", { botId });
      removeBot(botId);
    } catch (err) {
      console.error("Remove failed:", err);
    }
  };

  const getLastMessage = (botId: string) => {
    const msgs = messages[botId] ?? [];
    if (msgs.length === 0) return null;
    return msgs[msgs.length - 1];
  };

  return (
    <div className="w-[280px] bg-bg-sidebar flex flex-col h-screen border-r border-border select-none">
      {/* Header */}
      <div className="px-4 py-3.5 flex items-center justify-between">
        <h1 className="text-text-primary font-semibold text-[15px] tracking-tight">
          Chat Agent
        </h1>
        <button
          onClick={handleNewBot}
          className="w-8 h-8 rounded-full bg-accent/10 hover:bg-accent/20 flex items-center justify-center transition-colors cursor-pointer"
          title="New Bot"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3v10M3 8h10" stroke="#6ab3f3" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Search-like divider */}
      <div className="px-3 pb-2">
        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>

      {/* Bot list */}
      <div className="flex-1 overflow-y-auto">
        {bots.length === 0 && (
          <div className="px-4 py-8 text-center">
            <div className="text-text-muted text-sm">No bots yet</div>
            <button
              onClick={handleNewBot}
              className="mt-3 text-accent text-sm hover:underline cursor-pointer"
            >
              Create your first bot
            </button>
          </div>
        )}
        {bots.map((bot, i) => {
          const isActive = activeBotId === bot.id;
          const isThinking = processing[bot.id] ?? false;
          const lastMsg = getLastMessage(bot.id);
          const colorClass = BOT_COLORS[i % BOT_COLORS.length];
          const preview = lastMsg
            ? lastMsg.role === "user"
              ? `You: ${lastMsg.text}`
              : lastMsg.text
            : "No messages yet";

          return (
            <div
              key={bot.id}
              onClick={() => setActiveBot(bot.id)}
              className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer group transition-colors ${
                isActive
                  ? "bg-bg-selected/60"
                  : "hover:bg-bg-hover"
              }`}
            >
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div
                  className={`w-[46px] h-[46px] rounded-full bg-gradient-to-br ${colorClass} flex items-center justify-center text-white text-lg font-medium shadow-lg shadow-black/20`}
                >
                  {bot.name.charAt(0)}
                </div>
                <div
                  className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-bg-sidebar ${
                    isThinking ? "bg-amber-400" : "bg-accent-green"
                  } online-pulse`}
                />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-text-primary text-[14px] font-medium truncate">
                    {bot.name}
                  </span>
                  {lastMsg && (
                    <span className="text-text-muted text-[11px] ml-2 flex-shrink-0">
                      {new Date(lastMsg.timestamp).toLocaleTimeString("zh-CN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {isThinking && (
                    <span className="text-accent text-xs italic">typing...</span>
                  )}
                  {!isThinking && (
                    <span className="text-text-secondary text-[13px] truncate leading-tight">
                      {preview.slice(0, 50)}
                      {preview.length > 50 ? "..." : ""}
                    </span>
                  )}
                </div>
              </div>

              {/* Remove */}
              <button
                onClick={(e) => handleRemove(e, bot.id)}
                className="text-text-muted hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity p-1 cursor-pointer"
                title="Remove"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>

      {/* Bottom action */}
      <div className="p-3 border-t border-border">
        <button
          onClick={handleNewBot}
          className="w-full py-2.5 bg-accent/10 hover:bg-accent/20 text-accent rounded-lg text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-2"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          New Bot
        </button>
      </div>
    </div>
  );
}
