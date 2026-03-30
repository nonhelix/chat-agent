import type { Message } from "../types";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

const mdComponents: Components = {
  table: ({ children }) => (
    <div className="overflow-x-auto my-2">
      <table className="border-collapse text-sm w-full">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-gray-500">{children}</thead>
  ),
  th: ({ children }) => (
    <th className="text-left px-3 py-1.5 font-semibold text-gray-200">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-1.5 border-t border-gray-600">{children}</td>
  ),
  code: ({ className, children }) => {
    const isBlock = className?.startsWith("language-");
    if (isBlock) {
      return (
        <code className="block bg-gray-900 rounded-lg p-3 my-2 text-sm overflow-x-auto font-mono">
          {children}
        </code>
      );
    }
    return (
      <code className="bg-gray-900 px-1.5 py-0.5 rounded text-sm font-mono text-blue-300">
        {children}
      </code>
    );
  },
  pre: ({ children }) => <pre className="m-0">{children}</pre>,
  p: ({ children }) => <p className="my-1.5 leading-relaxed">{children}</p>,
  ul: ({ children }) => (
    <ul className="list-disc pl-5 my-1.5 space-y-0.5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 my-1.5 space-y-0.5">{children}</ol>
  ),
  h1: ({ children }) => (
    <h1 className="text-xl font-bold mt-3 mb-1.5">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-lg font-bold mt-2.5 mb-1">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-base font-bold mt-2 mb-1">{children}</h3>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      className="text-blue-400 underline"
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-3 border-gray-500 pl-3 my-2 text-gray-300 italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-gray-600 my-3" />,
};

export function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  const text = msg.text.trim();

  if (!text && msg.done) return null;

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs text-white mr-2 flex-shrink-0 mt-1">
          B
        </div>
      )}
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
          isUser
            ? "bg-blue-600 text-white rounded-br-sm"
            : "bg-gray-700 text-gray-100 rounded-bl-sm"
        }`}
      >
        {isUser ? (
          <p className="text-sm leading-relaxed m-0">{text}</p>
        ) : text ? (
          <div className="text-sm markdown-body">
            <Markdown remarkPlugins={[remarkGfm]} components={mdComponents}>
              {text}
            </Markdown>
          </div>
        ) : (
          <p className="text-sm text-gray-400 m-0">Thinking...</p>
        )}
        {!msg.done && msg.role === "bot" && (
          <span className="inline-block w-2 h-4 bg-blue-400 animate-pulse ml-0.5 align-text-bottom" />
        )}
        <div className="text-[10px] opacity-40 mt-1 text-right">
          {new Date(msg.timestamp).toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>
    </div>
  );
}
