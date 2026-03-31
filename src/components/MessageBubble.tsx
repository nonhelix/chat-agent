import type { Message } from "../types";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

const mdComponents: Components = {
  table: ({ children }) => (
    <div className="overflow-x-auto my-2 rounded-lg border border-white/5">
      <table className="border-collapse text-[13px] w-full">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-white/5">{children}</thead>
  ),
  th: ({ children }) => (
    <th className="text-left px-3 py-2 font-medium text-text-primary/80 text-[12px] uppercase tracking-wider">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-1.5 border-t border-white/5 text-[13px]">{children}</td>
  ),
  code: ({ className, children }) => {
    const isBlock = className?.startsWith("language-");
    if (isBlock) {
      return (
        <code className="block bg-code-bg rounded-lg p-3 my-2 text-[12px] overflow-x-auto font-mono leading-relaxed border border-white/5">
          {children}
        </code>
      );
    }
    return (
      <code className="bg-white/10 px-1.5 py-0.5 rounded text-[12px] font-mono text-accent">
        {children}
      </code>
    );
  },
  pre: ({ children }) => <pre className="m-0">{children}</pre>,
  p: ({ children }) => <p className="my-1 leading-[1.55] text-[13.5px]">{children}</p>,
  ul: ({ children }) => (
    <ul className="list-disc pl-5 my-1.5 space-y-0.5 text-[13.5px]">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 my-1.5 space-y-0.5 text-[13.5px]">{children}</ol>
  ),
  h1: ({ children }) => (
    <h1 className="text-[16px] font-semibold mt-3 mb-1">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-[15px] font-semibold mt-2 mb-1">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-[14px] font-semibold mt-2 mb-0.5">{children}</h3>
  ),
  a: ({ href, children }) => (
    <a href={href} className="text-accent hover:underline" target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-accent/40 pl-3 my-2 text-text-secondary italic text-[13px]">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-white/10 my-3" />,
};

export function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  const text = msg.text.trim();

  if (!text && msg.done) return null;

  const time = new Date(msg.timestamp).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"} mb-1 animate-message-in px-4`}
    >
      <div
        className={`max-w-[70%] relative px-3 py-1.5 ${
          isUser
            ? "bubble-out bg-bubble-out rounded-2xl rounded-br-sm"
            : "bubble-in bg-bubble-in rounded-2xl rounded-bl-sm"
        }`}
        style={{
          boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
        }}
      >
        {/* Bot name label */}
        {!isUser && (
          <div className="text-accent text-[12px] font-medium mb-0.5">
            Claude
          </div>
        )}

        {/* Content */}
        {isUser ? (
          <p className="text-[13.5px] leading-[1.55] text-white m-0">{text}</p>
        ) : text ? (
          <div className="text-text-primary markdown-body">
            <Markdown remarkPlugins={[remarkGfm]} components={mdComponents}>
              {text}
            </Markdown>
          </div>
        ) : (
          <div className="flex items-center gap-1 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-text-secondary typing-dot" />
            <span className="w-1.5 h-1.5 rounded-full bg-text-secondary typing-dot" />
            <span className="w-1.5 h-1.5 rounded-full bg-text-secondary typing-dot" />
          </div>
        )}

        {/* Streaming cursor */}
        {!msg.done && msg.role === "bot" && text && (
          <span className="inline-block w-0.5 h-3.5 bg-accent animate-pulse ml-0.5 align-text-bottom rounded-full" />
        )}

        {/* Timestamp */}
        <div className={`flex items-center justify-end gap-1 mt-0.5 ${isUser ? "-mb-0.5" : ""}`}>
          <span className="text-[11px] text-white/35 leading-none">{time}</span>
          {isUser && (
            <svg width="16" height="10" viewBox="0 0 16 10" className="text-white/35 flex-shrink-0">
              <path d="M1.5 5.5l3 3L11 2" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M5.5 5.5l3 3L15 2" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
