"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ChatCircleDots,
  CheckCircle,
  Eyeglasses,
  Handshake,
  Headset,
  Lifebuoy,
  Package,
  PaperPlaneRight,
  Plus,
  X,
} from "@phosphor-icons/react";
import { supportDepartments } from "@/lib/support/departments";
import type { SupportConversation, SupportConversationSummary } from "@/types/support";
import {
  closeConversation,
  createConversation,
  fetchConversation,
  listConversations,
  sendMessage,
} from "@/services/support";

const departmentIcons: Record<string, ReactNode> = {
  purchase: <Eyeglasses size={20} weight="regular" aria-hidden="true" />,
  order: <Package size={20} weight="regular" aria-hidden="true" />,
  after_sales: <Lifebuoy size={20} weight="regular" aria-hidden="true" />,
  business: <Handshake size={20} weight="regular" aria-hidden="true" />,
  other: <ChatCircleDots size={20} weight="regular" aria-hidden="true" />,
};

const statusLabels: Record<string, string> = {
  open: "باز",
  waiting: "در انتظار پاسخ",
  answered: "پاسخ داده شد",
  closed: "بسته شده",
};

function formatTime(value: string | null): string {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatDate(value: string | null): string {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(new Date(value));
  } catch {
    return "";
  }
}

type View = "departments" | "form" | "list" | "chat";

export default function SupportChat() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("departments");
  const [conversations, setConversations] = useState<SupportConversationSummary[]>([]);
  const [active, setActive] = useState<SupportConversation | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const [department, setDepartment] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const sendingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const refreshList = useCallback(async () => {
    const list = await listConversations();
    setConversations(list);
    setUnread(list.reduce((total, item) => total + (item.unread ?? 0), 0));
    return list;
  }, []);

  // Open from anywhere (footer button, other CTAs).
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("onyx:open-support", handler);
    return () => window.removeEventListener("onyx:open-support", handler);
  }, []);

  // Initial load whenever the panel opens.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const list = await refreshList();
        if (cancelled) return;
        if (list.length === 0) setView("departments");
        else setView((current) => (current === "departments" || current === "form" ? "list" : current));
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "خواندن گفتگوها ناموفق بود.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, refreshList]);

  // Light polling while open; refresh on tab focus.
  useEffect(() => {
    if (!open) return;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        await refreshList();
        if (active) setActive(await fetchConversation(active.id));
      } catch {
        /* transient errors surface on the next explicit action */
      }
    };
    const interval = window.setInterval(() => void tick(), 12000);
    const onFocus = () => void tick();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [open, active, refreshList]);

  // Keep the thread pinned to the latest message.
  useEffect(() => {
    if (view === "chat" && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [active, view, sending]);

  // Escape closes the panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const openConversation = async (id: string) => {
    setLoading(true);
    setError("");
    try {
      const conversation = await fetchConversation(id);
      setActive(conversation);
      setView("chat");
      setDraft("");
      void refreshList();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن گفتگو ناموفق بود.");
    } finally {
      setLoading(false);
    }
  };

  const chooseDepartment = (id: string) => {
    setDepartment(id);
    setView("form");
    setError("");
  };

  const startConversation = async () => {
    if (!department || sendingRef.current) return;
    if (name.trim().length < 2 || !firstMessage.trim()) {
      setError("نام و متن پیام را وارد کنید.");
      return;
    }
    sendingRef.current = true;
    setSending(true);
    setError("");
    try {
      const conversation = await createConversation({
        department,
        name: name.trim(),
        phone: phone.trim(),
        body: firstMessage.trim(),
      });
      setActive(conversation);
      setView("chat");
      setDraft("");
      setName("");
      setPhone("");
      setFirstMessage("");
      setDepartment(null);
      void refreshList();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ایجاد گفتگو ناموفق بود.");
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const submitMessage = async () => {
    if (!active || !draft.trim() || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setError("");
    try {
      const updated = await sendMessage(active.id, draft.trim());
      setActive(updated);
      setDraft("");
      void refreshList();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ارسال پیام ناموفق بود.");
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const closeActive = async () => {
    if (!active || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setError("");
    try {
      setActive(await closeConversation(active.id));
      void refreshList();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "بستن گفتگو ناموفق بود.");
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const backToList = () => {
    setView("list");
    setActive(null);
    setError("");
  };

  return (
    <div className="onyx-support">
      {open && (
        <div
          className="onyx-support-panel"
          role="dialog"
          aria-label="پشتیبانی آنلاین ONYX"
          id="onyx-support-panel"
        >
          <header className="onyx-support-head">
            <span className="onyx-support-head-icon" aria-hidden="true">
              <Headset size={20} />
            </span>
            <div className="onyx-support-head-text">
              <strong>پشتیبانی ONYX</strong>
              <span>پاسخگویی به مشتریان</span>
            </div>
            <button
              type="button"
              className="onyx-support-close"
              onClick={() => setOpen(false)}
              aria-label="بستن پنجره پشتیبانی"
            >
              <X size={18} />
            </button>
          </header>

          <div className="onyx-support-body">
            {loading && !active && view !== "chat" && (
              <p className="onyx-support-state" role="status">
                در حال بارگذاری…
              </p>
            )}

            {view === "departments" && (
              <div className="onyx-support-intro">
                <p className="onyx-support-greeting">سلام، چطور می‌تونیم کمکتون کنیم؟</p>
                <p className="onyx-support-hint">
                  یک بخش را انتخاب کنید تا گفتگوی شما با کارشناس مربوطه آغاز شود.
                </p>
                <div className="onyx-support-departments">
                  {supportDepartments.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="onyx-support-dept"
                      onClick={() => chooseDepartment(item.id)}
                    >
                      <span className="onyx-support-dept-icon" aria-hidden="true">
                        {departmentIcons[item.id]}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {view === "form" && department && (
              <div className="onyx-support-form">
                <button type="button" className="onyx-support-back" onClick={() => setView("departments")}>
                  <ArrowRight size={15} aria-hidden="true" /> بازگشت
                </button>
                <p className="onyx-support-greeting">
                  {supportDepartments.find((item) => item.id === department)?.label ?? "گفتگو"}
                </p>
                <label className="onyx-support-field">
                  <span>نام شما</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={80}
                    placeholder="نام و نام خانوادگی"
                  />
                </label>
                <label className="onyx-support-field">
                  <span>
                    شماره تماس <em>(اختیاری)</em>
                  </span>
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    maxLength={20}
                    inputMode="tel"
                    placeholder="۰۹۱۲…"
                  />
                </label>
                <label className="onyx-support-field">
                  <span>پیام شما</span>
                  <textarea
                    value={firstMessage}
                    onChange={(event) => setFirstMessage(event.target.value)}
                    maxLength={2000}
                    rows={3}
                    placeholder="چطور می‌توانیم کمک کنیم؟"
                  />
                </label>
                {error && (
                  <p className="onyx-support-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  className="onyx-support-send"
                  onClick={() => void startConversation()}
                  disabled={sending}
                >
                  <PaperPlaneRight size={16} aria-hidden="true" /> {sending ? "در حال ارسال…" : "شروع گفتگو"}
                </button>
              </div>
            )}

            {view === "list" && (
              <div className="onyx-support-list">
                <button
                  type="button"
                  className="onyx-support-new"
                  onClick={() => {
                    setDepartment(null);
                    setView("departments");
                  }}
                >
                  <Plus size={16} aria-hidden="true" /> گفتگوی جدید
                </button>
                {conversations.length === 0 && (
                  <p className="onyx-support-state">هنوز گفتگویی ندارید.</p>
                )}
                {conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    className="onyx-support-conv"
                    onClick={() => void openConversation(conversation.id)}
                  >
                    <span className="onyx-support-conv-top">
                      <strong>{conversation.department_label}</strong>
                      <span>{formatDate(conversation.last_message_at ?? conversation.date_created)}</span>
                    </span>
                    <span className="onyx-support-conv-preview">
                      {conversation.last_message || "گفتگوی جدید"}
                    </span>
                    <span className="onyx-support-conv-bottom">
                      <span className={`onyx-support-status is-${conversation.status}`}>
                        {statusLabels[conversation.status] ?? conversation.status}
                      </span>
                      {conversation.unread > 0 && (
                        <span className="onyx-support-unread">{conversation.unread}</span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {view === "chat" && active && (
              <div className="onyx-support-chat">
                <div className="onyx-support-chat-head">
                  <button
                    type="button"
                    className="onyx-support-back"
                    onClick={backToList}
                    aria-label="بازگشت به فهرست گفتگوها"
                  >
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                  <div>
                    <strong>{active.department_label}</strong>
                    <span className={`onyx-support-status is-${active.status}`}>
                      {statusLabels[active.status] ?? active.status}
                    </span>
                  </div>
                  {active.status !== "closed" && (
                    <button
                      type="button"
                      className="onyx-support-close-link"
                      onClick={() => void closeActive()}
                      disabled={sending}
                    >
                      <CheckCircle size={15} aria-hidden="true" /> پایان گفتگو
                    </button>
                  )}
                </div>

                <div className="onyx-support-thread" ref={scrollRef} role="log" aria-live="polite">
                  {active.messages.length === 0 && (
                    <p className="onyx-support-state">
                      گفتگوی شما آغاز شد. کارشناسان ما به‌زودی پاسخ می‌دهند.
                    </p>
                  )}
                  {active.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`onyx-support-bubble is-${
                        message.role === "customer" ? "customer" : "support"
                      }`}
                    >
                      <p>{message.body}</p>
                      <span className="onyx-support-meta">
                        {message.role === "support" ? "پشتیبانی ONYX" : message.author} ·{" "}
                        {formatTime(message.date)}
                      </span>
                    </div>
                  ))}
                </div>

                {active.status === "closed" ? (
                  <div className="onyx-support-closed">
                    <p>این گفتگو بسته شده است.</p>
                    <button
                      type="button"
                      className="onyx-support-send"
                      onClick={() => {
                        setDepartment(null);
                        setView("departments");
                      }}
                    >
                      <Plus size={16} aria-hidden="true" /> گفتگوی جدید
                    </button>
                  </div>
                ) : (
                  <div className="onyx-support-composer">
                    <textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          void submitMessage();
                        }
                      }}
                      maxLength={2000}
                      rows={1}
                      placeholder="پیام خود را بنویسید…"
                      aria-label="متن پیام"
                    />
                    <button
                      type="button"
                      className="onyx-support-send-icon"
                      onClick={() => void submitMessage()}
                      disabled={sending || !draft.trim()}
                      aria-label="ارسال پیام"
                    >
                      <PaperPlaneRight size={18} />
                    </button>
                  </div>
                )}
                {error && (
                  <p className="onyx-support-error" role="alert">
                    {error}
                  </p>
                )}
              </div>
            )}

            {error && view !== "chat" && view !== "form" && (
              <p className="onyx-support-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      )}

      {!open && (
        <button
          type="button"
          className="onyx-support-launcher"
          onClick={() => setOpen(true)}
          aria-label="پشتیبانی آنلاین"
          aria-expanded={open}
          aria-controls="onyx-support-panel"
        >
          <Headset size={26} />
          {unread > 0 && <span className="onyx-support-badge">{unread > 9 ? "۹+" : unread}</span>}
        </button>
      )}
    </div>
  );
}