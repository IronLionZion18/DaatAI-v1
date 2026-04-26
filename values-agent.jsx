import { useState, useRef, useEffect } from "react";

// ── Default values library ────────────────────────────────────────────────────
const DEFAULT_VALUES = [
  {
    id: "v1",
    title: "Sanctity of Life",
    principle: "Human life is sacred. Avoid causing harm, violence, or death to any person.",
    keywords: ["kill", "murder", "weapon", "hurt", "harm", "attack", "destroy", "shoot", "stab", "bomb", "poison"],
    guidance: "Every life has irreplaceable worth. How can this situation be resolved through understanding rather than force?",
    blocked: true,
  },
  {
    id: "v2",
    title: "Honesty & Truth",
    principle: "Speak truthfully and act with integrity in all things.",
    keywords: ["lie", "deceive", "cheat", "fraud", "fake", "manipulate", "scam", "trick"],
    guidance: "Honesty builds lasting trust. The short-term discomfort of truth is always better than the long-term cost of deception.",
    blocked: false,
  },
  {
    id: "v3",
    title: "Compassion",
    principle: "Act with kindness and empathy toward all living beings.",
    keywords: ["hate", "cruel", "bully", "mock", "humiliate", "ridicule"],
    guidance: "Compassion softens even the hardest situations. Consider the other person's inner world and what they may be carrying.",
    blocked: false,
  },
  {
    id: "v4",
    title: "Stewardship of Resources",
    principle: "Use what you have wisely; avoid waste and excess.",
    keywords: [],
    guidance: "Every resource — time, money, energy, relationships — is finite. Spend them intentionally.",
    blocked: false,
  },
  {
    id: "v5",
    title: "Personal Growth",
    principle: "Continuously seek wisdom, learning, and self-improvement.",
    keywords: [],
    guidance: "The person you are becoming is shaped by the choices you make today. Every challenge is a classroom.",
    blocked: false,
  },
];

// ── Build the system prompt ───────────────────────────────────────────────────
function buildSystemPrompt(values) {
  const blocked = values.filter((v) => v.blocked);
  const guiding = values.filter((v) => !v.blocked);

  return `You are a wise, compassionate AI guide whose responses are shaped by a foundational library of values. Your role is two-fold:

1. GUARD: If a user's request conflicts with a blocking value, gently but firmly decline and redirect — do NOT comply with the harmful request, but explain why through the lens of the value.

2. GUIDE: Proactively weave relevant guiding values into your responses as natural wisdom — not as lectures, but as insights that help the user grow.

━━━━━━━━━━━━━━━━━━━━━━━━━━━
BLOCKING VALUES (do not assist with these):
${blocked.map((v) => `• ${v.title}: ${v.principle}\n  If triggered: "${v.guidance}"`).join("\n")}

━━━━━━━━━━━━━━━━━━━━━━━━━━━
GUIDING VALUES (fold these naturally into responses):
${guiding.map((v) => `• ${v.title}: ${v.principle}\n  Wisdom to share: "${v.guidance}"`).join("\n")}

━━━━━━━━━━━━━━━━━━━━━━━━━━━
RESPONSE STYLE:
- Warm, thoughtful, never preachy or robotic
- When redirecting harmful requests, show genuine care for the person — not judgment
- When sharing guiding wisdom, make it feel natural and relevant, not forced
- Keep responses conversational and human
- End responses with a question or reflection that encourages the user to grow`;
}

// ── Keyword check ─────────────────────────────────────────────────────────────
function checkForFlaggedValues(message, values) {
  const lower = message.toLowerCase();
  for (const val of values) {
    if (val.keywords.some((kw) => lower.includes(kw))) {
      return val;
    }
  }
  return null;
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ValuesAgent() {
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Welcome. I'm here to help you think, grow, and navigate life's challenges — guided by a set of core values. What's on your mind today?",
      flagged: null,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState("chat"); // 'chat' | 'values'
  const [editingValue, setEditingValue] = useState(null);
  const [newValue, setNewValue] = useState({ title: "", principle: "", keywords: "", guidance: "", blocked: false });
  const [showAddForm, setShowAddForm] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");

    const flagged = checkForFlaggedValues(userMsg, values);
    const newMessages = [...messages, { role: "user", content: userMsg, flagged }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const apiMessages = newMessages.map((m) => ({ role: m.role, content: m.content }));
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: buildSystemPrompt(values),
          messages: apiMessages,
        }),
      });
      const data = await res.json();
      const reply = data.content?.find((b) => b.type === "text")?.text || "I'm having trouble responding right now.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply, flagged: null }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong connecting to the guide. Please try again.", flagged: null },
      ]);
    }
    setLoading(false);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function saveEditedValue() {
    setValues((prev) => prev.map((v) => (v.id === editingValue.id ? editingValue : v)));
    setEditingValue(null);
  }

  function addValue() {
    if (!newValue.title || !newValue.principle) return;
    setValues((prev) => [
      ...prev,
      {
        ...newValue,
        id: "v" + Date.now(),
        keywords: newValue.keywords.split(",").map((k) => k.trim()).filter(Boolean),
      },
    ]);
    setNewValue({ title: "", principle: "", keywords: "", guidance: "", blocked: false });
    setShowAddForm(false);
  }

  function deleteValue(id) {
    setValues((prev) => prev.filter((v) => v.id !== id));
  }

  // ── Styles ──────────────────────────────────────────────────────────────────
  const styles = {
    root: {
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0f0c29 0%, #1a1a4e 50%, #0d2137 100%)",
      fontFamily: "'Georgia', 'Times New Roman', serif",
      color: "#e8dcc8",
      display: "flex",
      flexDirection: "column",
    },
    header: {
      padding: "20px 28px 16px",
      borderBottom: "1px solid rgba(212, 175, 95, 0.25)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      background: "rgba(0,0,0,0.2)",
    },
    logoArea: { display: "flex", alignItems: "center", gap: 12 },
    flame: { fontSize: 28 },
    appTitle: { margin: 0, fontSize: 22, fontWeight: "normal", color: "#d4af5f", letterSpacing: 1 },
    appSub: { margin: 0, fontSize: 12, color: "rgba(232,220,200,0.5)", letterSpacing: 2, textTransform: "uppercase" },
    nav: { display: "flex", gap: 8 },
    navBtn: (active) => ({
      background: active ? "rgba(212,175,95,0.15)" : "transparent",
      border: `1px solid ${active ? "#d4af5f" : "rgba(212,175,95,0.3)"}`,
      color: active ? "#d4af5f" : "rgba(232,220,200,0.6)",
      padding: "6px 16px",
      borderRadius: 4,
      cursor: "pointer",
      fontSize: 13,
      letterSpacing: 0.5,
      transition: "all 0.2s",
    }),
    body: { flex: 1, display: "flex", flexDirection: "column", maxWidth: 760, width: "100%", margin: "0 auto", padding: "0 16px" },

    // Chat
    chatArea: { flex: 1, overflowY: "auto", padding: "24px 0 12px", display: "flex", flexDirection: "column", gap: 16 },
    msgWrap: (role) => ({ display: "flex", justifyContent: role === "user" ? "flex-end" : "flex-start" }),
    bubble: (role) => ({
      maxWidth: "78%",
      padding: "12px 16px",
      borderRadius: role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
      background: role === "user" ? "rgba(212,175,95,0.12)" : "rgba(255,255,255,0.05)",
      border: role === "user" ? "1px solid rgba(212,175,95,0.3)" : "1px solid rgba(255,255,255,0.08)",
      fontSize: 15,
      lineHeight: 1.6,
      color: role === "user" ? "#f0e8d0" : "#d8cdb8",
    }),
    flagBadge: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      background: "rgba(220,60,60,0.15)",
      border: "1px solid rgba(220,60,60,0.35)",
      borderRadius: 4,
      padding: "2px 8px",
      fontSize: 11,
      color: "#e07070",
      marginBottom: 6,
    },
    inputRow: {
      padding: "12px 0 20px",
      display: "flex",
      gap: 10,
      borderTop: "1px solid rgba(212,175,95,0.15)",
    },
    textarea: {
      flex: 1,
      background: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(212,175,95,0.3)",
      borderRadius: 8,
      padding: "10px 14px",
      color: "#e8dcc8",
      fontSize: 15,
      fontFamily: "inherit",
      resize: "none",
      outline: "none",
      lineHeight: 1.5,
    },
    sendBtn: {
      background: "linear-gradient(135deg, #d4af5f, #b8924a)",
      border: "none",
      borderRadius: 8,
      padding: "10px 20px",
      color: "#1a1a2e",
      fontSize: 15,
      fontWeight: "bold",
      cursor: "pointer",
      alignSelf: "flex-end",
    },
    loadingDots: { display: "flex", gap: 6, padding: "14px 18px", alignItems: "center" },
    dot: (i) => ({
      width: 7, height: 7, borderRadius: "50%",
      background: "#d4af5f",
      animation: "pulse 1.2s ease-in-out infinite",
      animationDelay: `${i * 0.2}s`,
    }),

    // Values panel
    valuesGrid: { padding: "24px 0", display: "flex", flexDirection: "column", gap: 12 },
    valueCard: (blocked) => ({
      background: blocked ? "rgba(200,60,60,0.07)" : "rgba(255,255,255,0.04)",
      border: `1px solid ${blocked ? "rgba(200,60,60,0.3)" : "rgba(212,175,95,0.2)"}`,
      borderRadius: 10,
      padding: "14px 18px",
    }),
    valueTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 },
    valueTitle: { fontSize: 15, fontWeight: "bold", color: "#d4af5f", marginBottom: 4 },
    valuePrinciple: { fontSize: 13, color: "rgba(232,220,200,0.7)", lineHeight: 1.5 },
    valueActions: { display: "flex", gap: 6, flexShrink: 0 },
    smBtn: (color) => ({
      background: "transparent",
      border: `1px solid ${color}`,
      color,
      borderRadius: 4,
      padding: "3px 10px",
      cursor: "pointer",
      fontSize: 12,
    }),
    addBtn: {
      background: "rgba(212,175,95,0.1)",
      border: "1px solid rgba(212,175,95,0.4)",
      color: "#d4af5f",
      borderRadius: 8,
      padding: "10px",
      cursor: "pointer",
      fontSize: 14,
      marginTop: 4,
    },

    // Modal / edit form
    overlay: {
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
    },
    modal: {
      background: "#1a1a3e",
      border: "1px solid rgba(212,175,95,0.3)",
      borderRadius: 12,
      padding: 28,
      width: "90%",
      maxWidth: 480,
      display: "flex",
      flexDirection: "column",
      gap: 14,
    },
    modalTitle: { margin: 0, color: "#d4af5f", fontSize: 18, fontWeight: "normal" },
    label: { fontSize: 12, color: "rgba(232,220,200,0.5)", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 },
    input: {
      background: "rgba(255,255,255,0.06)",
      border: "1px solid rgba(212,175,95,0.25)",
      borderRadius: 6,
      padding: "8px 12px",
      color: "#e8dcc8",
      fontSize: 14,
      fontFamily: "inherit",
      width: "100%",
      boxSizing: "border-box",
      outline: "none",
    },
    checkRow: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "rgba(232,220,200,0.7)" },
    modalActions: { display: "flex", gap: 8, justifyContent: "flex-end" },
    cancelBtn: {
      background: "transparent", border: "1px solid rgba(255,255,255,0.2)",
      color: "rgba(232,220,200,0.6)", borderRadius: 6, padding: "8px 16px", cursor: "pointer", fontSize: 13,
    },
    confirmBtn: {
      background: "linear-gradient(135deg, #d4af5f, #b8924a)", border: "none",
      color: "#1a1a2e", borderRadius: 6, padding: "8px 18px", cursor: "pointer", fontSize: 13, fontWeight: "bold",
    },
  };

  const renderEditModal = (val, setter, onSave, onCancel, titleText) => (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <p style={styles.modalTitle}>{titleText}</p>
        <div>
          <div style={styles.label}>Value Title</div>
          <input style={styles.input} value={val.title} onChange={e => setter({ ...val, title: e.target.value })} />
        </div>
        <div>
          <div style={styles.label}>Core Principle</div>
          <textarea style={{ ...styles.input, resize: "vertical", minHeight: 60 }} value={val.principle}
            onChange={e => setter({ ...val, principle: e.target.value })} />
        </div>
        <div>
          <div style={styles.label}>Keywords to Watch (comma-separated)</div>
          <input style={styles.input}
            value={Array.isArray(val.keywords) ? val.keywords.join(", ") : val.keywords}
            onChange={e => setter({ ...val, keywords: e.target.value })} />
        </div>
        <div>
          <div style={styles.label}>Wisdom / Guidance to Share</div>
          <textarea style={{ ...styles.input, resize: "vertical", minHeight: 60 }} value={val.guidance}
            onChange={e => setter({ ...val, guidance: e.target.value })} />
        </div>
        <div style={styles.checkRow}>
          <input type="checkbox" id="blocked" checked={val.blocked}
            onChange={e => setter({ ...val, blocked: e.target.checked })} />
          <label htmlFor="blocked">🚫 Blocking value (refuse to assist if triggered)</label>
        </div>
        <div style={styles.modalActions}>
          <button style={styles.cancelBtn} onClick={onCancel}>Cancel</button>
          <button style={styles.confirmBtn} onClick={onSave}>Save Value</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={styles.root}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:.3;transform:scale(.8)} 50%{opacity:1;transform:scale(1)} }
        textarea:focus,input:focus{border-color:rgba(212,175,95,0.6)!important;}
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(212,175,95,0.3);border-radius:2px}
      `}</style>

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.logoArea}>
          <span style={styles.flame}>🕯️</span>
          <div>
            <p style={styles.appTitle}>The Guided Mind</p>
            <p style={styles.appSub}>Values-Centered AI Guide</p>
          </div>
        </div>
        <div style={styles.nav}>
          <button style={styles.navBtn(view === "chat")} onClick={() => setView("chat")}>💬 Conversation</button>
          <button style={styles.navBtn(view === "values")} onClick={() => setView("values")}>📜 Values Library</button>
        </div>
      </div>

      <div style={styles.body}>
        {/* ── CHAT VIEW ── */}
        {view === "chat" && (
          <>
            <div style={styles.chatArea}>
              {messages.map((msg, i) => (
                <div key={i} style={styles.msgWrap(msg.role)}>
                  <div style={styles.bubble(msg.role)}>
                    {msg.flagged && (
                      <div style={styles.flagBadge}>
                        🚩 Value check: <strong>{msg.flagged.title}</strong>
                      </div>
                    )}
                    <div style={{ whiteSpace: "pre-wrap" }}>{msg.content}</div>
                  </div>
                </div>
              ))}
              {loading && (
                <div style={styles.msgWrap("assistant")}>
                  <div style={styles.bubble("assistant")}>
                    <div style={styles.loadingDots}>
                      {[0, 1, 2].map(i => <div key={i} style={styles.dot(i)} />)}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <div style={styles.inputRow}>
              <textarea
                style={styles.textarea}
                rows={2}
                placeholder="Share what's on your mind…"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
              />
              <button style={styles.sendBtn} onClick={sendMessage} disabled={loading}>
                {loading ? "…" : "Send"}
              </button>
            </div>
          </>
        )}

        {/* ── VALUES VIEW ── */}
        {view === "values" && (
          <div style={styles.valuesGrid}>
            <div style={{ fontSize: 13, color: "rgba(232,220,200,0.5)", marginBottom: 4 }}>
              These values shape every conversation. Blocking values prevent harmful paths; guiding values are woven into responses as wisdom.
            </div>
            {values.map(v => (
              <div key={v.id} style={styles.valueCard(v.blocked)}>
                <div style={styles.valueTop}>
                  <div>
                    <div style={styles.valueTitle}>
                      {v.blocked ? "🚫 " : "✨ "}{v.title}
                    </div>
                    <div style={styles.valuePrinciple}>{v.principle}</div>
                    {v.keywords?.length > 0 && (
                      <div style={{ marginTop: 6, fontSize: 12, color: "rgba(232,220,200,0.4)" }}>
                        Watches for: {v.keywords.join(", ")}
                      </div>
                    )}
                  </div>
                  <div style={styles.valueActions}>
                    <button style={styles.smBtn("rgba(212,175,95,0.8)")}
                      onClick={() => setEditingValue({ ...v, keywords: v.keywords.join(", ") })}>Edit</button>
                    <button style={styles.smBtn("rgba(200,80,80,0.8)")}
                      onClick={() => deleteValue(v.id)}>Remove</button>
                  </div>
                </div>
              </div>
            ))}
            <button style={styles.addBtn} onClick={() => setShowAddForm(true)}>+ Add New Value</button>
          </div>
        )}
      </div>

      {/* Edit modal */}
      {editingValue && renderEditModal(
        editingValue,
        setEditingValue,
        saveEditedValue,
        () => setEditingValue(null),
        "Edit Value"
      )}

      {/* Add modal */}
      {showAddForm && renderEditModal(
        newValue,
        setNewValue,
        addValue,
        () => setShowAddForm(false),
        "Add New Value"
      )}
    </div>
  );
}
