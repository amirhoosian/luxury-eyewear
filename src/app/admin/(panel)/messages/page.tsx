"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowClockwise,
  CheckCircle,
  PaperPlaneRight,
  UserCircle,
} from "@phosphor-icons/react";
import { EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import {
  getMessage,
  listMessages,
  replyMessage,
  updateMessage,
} from "@/services/admin";
import type { AdminMessage, AdminMessageListPage } from "@/types/admin";

const statusTabs: { value: string; label: string }[] = [
  { value: "", label: "همه" },
  { value: "new", label: "جدید" },
  { value: "open", label: "باز" },
  { value: "waiting", label: "در انتظار" },
  { value: "resolved", label: "حل‌شده" },
];

const statusLabels: Record<string, string> = {
  new: "جدید",
  open: "باز",
  waiting: "در انتظار پاسخ",
  resolved: "حل‌شده",
};

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function AdminMessagesPage() {
  const toast = useAdminToast();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminMessageListPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminMessage | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await listMessages({ status: status || undefined, search: search || undefined, page, per_page: 20 }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن پیام‌ها ناموفق بود.");
    }
  }, [status, search, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const openConversation = async (id: string) => {
    setSelectedId(id);
    setDetailLoading(true);
    setDetail(null);
    setReply("");
    try {
      setDetail(await getMessage(id));
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "خواندن گفتگو ناموفق بود.");
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async (next: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      const updated = await updateMessage(detail.id, { status: next });
      setDetail(updated);
      toast.push("success", "وضعیت گفتگو به‌روزرسانی شد.");
      void load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "به‌روزرسانی ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const assign = async (value: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      const updated = await updateMessage(detail.id, { assignee: value ? Number(value) : null });
      setDetail(updated);
      toast.push("success", "مسئول گفتگو به‌روزرسانی شد.");
      void load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "به‌روزرسانی ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async () => {
    if (!detail || !reply.trim()) {
      toast.push("error", "متن پاسخ را وارد کنید.");
      return;
    }
    setBusy(true);
    try {
      const updated = await replyMessage(detail.id, reply.trim());
      setDetail(updated);
      setReply("");
      toast.push("success", "پاسخ ثبت شد.");
      void load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ثبت پاسخ ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-messages">
      <SectionHeader eyebrow="پشتیبانی مشتریان / ONYX SHOP" title="صندوق پیام‌ها" />

      <div className="admin-toolbar">
        <div className="admin-tabs" role="tablist">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={status === tab.value ? "is-active" : ""}
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
            >
              {tab.label}
              {tab.value === "new" && data && data.unanswered > 0 && <span className="admin-tab-count">{data.unanswered}</span>}
            </button>
          ))}
        </div>
        <label className="admin-search">
          <span className="sr-only">جستجو در پیام‌ها</span>
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="جستجو در نام، ایمیل یا موضوع…"
          />
          <button type="button" className="admin-secondary-button" onClick={() => void load()}>
            <ArrowClockwise size={15} aria-hidden="true" /> جستجو
          </button>
        </label>
      </div>

      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {!error && !data && <LoadingState label="در حال خواندن پیام‌ها…" />}
      {!error && data && data.messages.length === 0 && (
        <EmptyState title="پیامی وجود ندارد." hint="پیام‌های مشتریان از فرم تماس فروشگاه اینجا نمایش داده می‌شوند." />
      )}

      {!error && data && data.messages.length > 0 && (
        <div className="admin-messages-grid">
          <div className="admin-message-list">
            {data.messages.map((message) => (
              <button
                key={message.id}
                type="button"
                className={`admin-message-item ${selectedId === message.id ? "is-active" : ""} ${message.read ? "" : "is-unread"}`}
                onClick={() => void openConversation(message.id)}
              >
                <span className="admin-message-avatar" aria-hidden="true">
                  {(message.name || "؟").trim().charAt(0)}
                </span>
                <span className="admin-message-main">
                  <span className="admin-message-top">
                    <strong>{message.name || "مهمان"}</strong>
                    <span className="admin-message-date">{formatDate(message.date_created)}</span>
                  </span>
                  <span className="admin-message-subject">{message.subject}</span>
                  <span className="admin-message-preview">{message.body.slice(0, 90)}</span>
                </span>
                <span className="admin-message-badges">
                  <StatusPill value={message.status} label={statusLabels[message.status] ?? message.status} />
                  {message.replies.length > 0 && <span className="admin-count-badge">{message.replies.length}</span>}
                </span>
              </button>
            ))}
          </div>

          <div className="admin-message-detail">
            {detailLoading && <LoadingState label="در حال بارگذاری گفتگو…" />}
            {!detailLoading && !detail && (
              <EmptyState title="یک گفتگو را انتخاب کنید." hint="برای مشاهدهٔ متن و ارسال پاسخ، از فهرست سمت راست انتخاب کنید." />
            )}
            {!detailLoading && detail && (
              <>
                <div className="admin-message-head">
                  <div>
                    <span className="admin-eyebrow">{detail.email}</span>
                    <h3>{detail.subject}</h3>
                  </div>
                  <StatusPill value={detail.status} label={statusLabels[detail.status] ?? detail.status} />
                </div>

                <div className="admin-message-meta">
                  <span>
                    <UserCircle size={15} aria-hidden="true" /> {detail.name || "مهمان"}
                  </span>
                  {detail.phone && <span dir="ltr">{detail.phone}</span>}
                  <span>{formatDate(detail.date_created)}</span>
                </div>

                <div className="admin-message-thread">
                  <div className="admin-message-bubble is-incoming">
                    <p>{detail.body}</p>
                  </div>
                  {detail.replies.map((item) => (
                    <div key={item.id} className="admin-message-bubble is-outgoing">
                      <div className="admin-message-bubble-meta">
                        <strong>{item.author}</strong>
                        <span>{formatDate(item.date)}</span>
                      </div>
                      <p>{item.body}</p>
                    </div>
                  ))}
                </div>

                <div className="admin-message-controls">
                  <label>
                    وضعیت
                    <select value={detail.status} onChange={(event) => void changeStatus(event.target.value)} disabled={busy}>
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    مسئول پیگیری
                    <select value={detail.assignee ?? ""} onChange={(event) => void assign(event.target.value)} disabled={busy}>
                      <option value="">بدون مسئول</option>
                      {(data?.assignees ?? []).map((person) => (
                        <option key={person.id} value={person.id}>{person.name}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="admin-reply">
                  <label>
                    پاسخ شما
                    <textarea
                      rows={4}
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      placeholder="پاسخ خود را بنویسید…"
                    />
                  </label>
                  <div className="admin-reply-actions">
                    <button type="button" className="admin-primary-button" onClick={() => void sendReply()} disabled={busy}>
                      <PaperPlaneRight size={15} aria-hidden="true" /> ارسال پاسخ
                    </button>
                    {detail.status !== "resolved" && (
                      <button type="button" className="admin-secondary-button" onClick={() => void changeStatus("resolved")} disabled={busy}>
                        <CheckCircle size={15} aria-hidden="true" /> حل شد
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {data && data.total_pages > 1 && (
        <div className="admin-pagination">
          <button type="button" className="admin-secondary-button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            قبلی
          </button>
          <span>صفحه {page} از {data.total_pages}</span>
          <button type="button" className="admin-secondary-button" disabled={page >= data.total_pages} onClick={() => setPage((p) => p + 1)}>
            بعدی
          </button>
        </div>
      )}
    </div>
  );
}