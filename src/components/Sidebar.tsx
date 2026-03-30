import { invoke } from "@tauri-apps/api/core";
import { useChatStore } from "../store/useChatStore";
import type { BotInfo } from "../types";

export function Sidebar() {
  const { bots, activeBotId, setActiveBot, addBot, removeBot } =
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

  return (
    <div className="w-56 bg-gray-900 flex flex-col h-screen border-r border-gray-700">
      <div className="p-4 text-white font-bold text-lg border-b border-gray-700">
        Chat Agent
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-3 py-2 text-gray-400 text-xs uppercase tracking-wider">
          Bots
        </div>
        {bots.map((bot) => (
          <div
            key={bot.id}
            onClick={() => setActiveBot(bot.id)}
            className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-800 group ${
              activeBotId === bot.id ? "bg-gray-800" : ""
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-sm flex-shrink-0 text-white">
              B
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm truncate">{bot.name}</div>
              <div className="text-xs text-green-400">ready</div>
            </div>
            <button
              onClick={(e) => handleRemove(e, bot.id)}
              className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 text-xs"
              title="Remove bot"
            >
              x
            </button>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-gray-700">
        <button
          onClick={handleNewBot}
          className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm cursor-pointer"
        >
          + New Bot
        </button>
      </div>
    </div>
  );
}
