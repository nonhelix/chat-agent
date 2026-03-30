export interface BotInfo {
  id: string;
  name: string;
  status: string;
}

export interface Message {
  id: string;
  botId: string;
  role: "user" | "bot";
  text: string;
  timestamp: number;
  done: boolean;
}
