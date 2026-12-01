"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send, RotateCcw, ExternalLink } from "lucide-react";

interface QuickReplyItem {
  action: {
    type: string;
    label: string;
    data?: string;
    displayText?: string;
  };
}

interface FlexBubble {
  hero?: { url?: string };
  header?: { contents?: { text?: string }[] };
  body?: { contents?: { text?: string; weight?: string }[] };
  footer?: {
    contents?: {
      action?: { type: string; label: string; data?: string; uri?: string; displayText?: string };
    }[];
  };
}

interface LineMessage {
  type: string;
  text?: string;
  altText?: string;
  quickReply?: { items: QuickReplyItem[] };
  contents?: {
    type: "bubble" | "carousel";
    contents?: FlexBubble[];
    header?: FlexBubble["header"];
    body?: FlexBubble["body"];
    footer?: FlexBubble["footer"];
  };
}

interface ChatEntry {
  id: string;
  sender: "user" | "bot";
  text?: string;
  messages?: LineMessage[];
}

export default function LineSimulatorPage() {
  const [entries, setEntries] = useState<ChatEntry[]>([
    {
      id: "init",
      sender: "bot",
      text: "กดปุ่ม 'เริ่มคุย (Follow)' หรือพิมพ์คำถามเช่น 'แนะนำน้ำมันเครื่อง' หรือ 'กระบะดีเซลไมล์แสนสอง' เพื่อทดสอบ LINE OA Webhook จริงได้เลยครับ",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendEvent = async (event: Record<string, unknown>, userLabel?: string) => {
    if (userLabel) {
      setEntries((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, sender: "user", text: userLabel },
      ]);
    }
    setLoading(true);
    try {
      const res = await fetch("/api/line/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-simulator": "true",
        },
        body: JSON.stringify({
          events: [{ ...event, source: { userId: "liff-demo-user" } }],
        }),
      });
      const data = await res.json();
      const botMessages: LineMessage[] = (data.responses || []).flat();
      setEntries((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, sender: "bot", messages: botMessages },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input.trim();
    setInput("");
    sendEvent({ type: "message", message: { id: String(Date.now()), type: "text", text } }, text);
  };

  const handlePostback = (data: string, label: string) => {
    sendEvent({ type: "postback", postback: { data } }, label);
  };

  const renderBubble = (bubble: FlexBubble, idx: number) => (
    <div
      key={idx}
      className="w-64 shrink-0 bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm text-slate-800"
    >
      {bubble.hero?.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={bubble.hero.url} alt="" className="w-full h-32 object-cover" />
      )}
      {bubble.header?.contents && (
        <div className="bg-slate-900 text-white px-4 py-3">
          {bubble.header.contents.map((c, i) => (
            <div key={i} className={i === 0 ? "text-xs text-sky-400 font-bold" : "font-bold text-sm"}>
              {c.text}
            </div>
          ))}
        </div>
      )}
      {bubble.body?.contents && (
        <div className="p-3.5 space-y-1.5 text-xs">
          {bubble.body.contents.map((c, i) =>
            c.text ? (
              <div key={i} className={c.weight === "bold" ? "font-bold text-sm text-slate-900" : "text-slate-600"}>
                {c.text}
              </div>
            ) : null
          )}
        </div>
      )}
      {bubble.footer?.contents && (
        <div className="p-3 pt-0 space-y-1.5">
          {bubble.footer.contents.map((btn, i) => {
            const act = btn.action;
            if (!act) return null;
            if (act.type === "postback" && act.data) {
              return (
                <button
                  key={i}
                  onClick={() => handlePostback(act.data!, act.displayText || act.label)}
                  className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition"
                >
                  {act.label}
                </button>
              );
            }
            if (act.type === "uri" && act.uri) {
              const localHref = act.uri.replace(/^https?:\/\/[^/]+/, "");
              return (
                <Link
                  key={i}
                  href={localHref || "/liff"}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1 transition"
                >
                  {act.label} <ExternalLink className="w-3 h-3" />
                </Link>
              );
            }
            return null;
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#7494c0] flex flex-col">
      <header className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-1.5 rounded-lg hover:bg-slate-800">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="font-bold text-sm">LINE OA Simulator — ร้านวัฒนาน้ำมันเครื่อง</div>
            <div className="text-[11px] text-emerald-400">Connected to /api/line/webhook</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => sendEvent({ type: "follow" }, "[Follow / เปิดเมนู]")}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold"
          >
            เริ่มคุย (Follow)
          </button>
          <button
            onClick={() => setEntries([])}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700"
            title="ล้างแชท"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto p-4 space-y-4 overflow-y-auto">
        {entries.map((entry) =>
          entry.sender === "user" ? (
            <div key={entry.id} className="flex justify-end">
              <div className="bg-[#98e165] text-slate-900 px-4 py-2.5 rounded-2xl rounded-tr-sm max-w-[80%] text-sm shadow-xs">
                {entry.text}
              </div>
            </div>
          ) : (
            <div key={entry.id} className="space-y-2.5">
              {entry.text && (
                <div className="bg-white text-slate-800 px-4 py-2.5 rounded-2xl rounded-tl-sm max-w-[85%] text-sm shadow-xs">
                  {entry.text}
                </div>
              )}
              {entry.messages?.map((msg, idx) => (
                <div key={idx} className="space-y-2">
                  {msg.type === "text" && msg.text && (
                    <div className="bg-white text-slate-800 px-4 py-2.5 rounded-2xl rounded-tl-sm max-w-[85%] text-sm whitespace-pre-line shadow-xs">
                      {msg.text}
                    </div>
                  )}
                  {msg.type === "flex" && msg.contents?.type === "bubble" &&
                    renderBubble(msg.contents, idx)}
                  {msg.type === "flex" &&
                    msg.contents?.type === "carousel" &&
                    msg.contents.contents && (
                      <div className="flex gap-3 overflow-x-auto pb-2">
                        {msg.contents.contents.map((b, bi) => renderBubble(b, bi))}
                      </div>
                    )}
                  {msg.quickReply?.items && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.quickReply.items.map((qr, qi) => (
                        <button
                          key={qi}
                          onClick={() =>
                            qr.action.data &&
                            handlePostback(
                              qr.action.data,
                              qr.action.displayText || qr.action.label
                            )
                          }
                          className="px-3.5 py-1.5 rounded-full bg-white hover:bg-sky-50 text-sky-700 border border-sky-300 text-xs font-semibold shadow-xs transition"
                        >
                          {qr.action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        )}
        {loading && (
          <div className="text-xs text-white/90 animate-pulse">กำลังตอบกลับ...</div>
        )}
      </main>

      {/* Quick Prompts + Input */}
      <footer className="bg-white border-t p-3">
        <div className="max-w-2xl mx-auto space-y-2">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              "แนะนำน้ำมันเครื่อง",
              "ขับกระบะดีเซล ไมล์ 130,000 กม.",
              "รถเก๋งไฮบริดป้ายแดง",
              "มอเตอร์ไซค์ออโตเมติก",
              "เช็คออเดอร์",
            ].map((q) => (
              <button
                key={q}
                onClick={() =>
                  sendEvent(
                    { type: "message", message: { id: String(Date.now()), type: "text", text: q } },
                    q
                  )
                }
                className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs shrink-0"
              >
                {q}
              </button>
            ))}
          </div>
          <form onSubmit={handleTextSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="พิมพ์ข้อความทดสอบ LINE OA..."
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
}
