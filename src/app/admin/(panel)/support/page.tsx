"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowClockwise,
  CheckCircle,
  Headset,
  PaperPlaneRight,
  UserCircle,
} from "@phosphor-icons/react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeader,
  StatusPill,
  useAdminToast,
} from "@/components/admin/ui";
import { supportDepartments } from "@/lib/support/departments";
import {
  getSupportConversation,
  listSupportConversations,
  replySupportConversation,
  updateSupportConversation,
} from "@/services/admin";
import type { SupportConversation, SupportConversationListPage } from "@/types/support";

const statusTabs: { value: string; label: string }[] = [
  { value: "", label: "همه" },
  { value: "waiting", label: "در انتظار" },
  { value: "answered", label: "پاسخ داده‌شده" },
  { value: "open", label: "باز" },
  { value: "closed", label: "بسته" },
];

const statusLabels: Record<string, string> = {
  open: "باز",
  waiting: "در انتظار پاسخ",
  answered: "پاسخ داده شد",
  closed: "بسته شده",
};

function formatDate(value: string | null): string {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

function departmentLabel(id: string): string {
  return supportDepartments.find((department) => department.id === id)?.label ?? "سایر موارد";
}

export default function AdminSupportPage() {
  const toast = useAdminToast();
  const [status, setStatus] = useState("");
  const [department, setDepartment] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SupportConversationListPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SupportConversation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(
        await listSupportConversations({
          status: status || undefined,
          department: department || undefined,
          search: search || undefined,
          page,
          per_page: 20,
        }),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن گفتگوها ناموفق بود.");
    }
  }, [status, department, search, page]);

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
      setDetail(await getSupportConversation(id));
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
      setDetail(await updateSupportConversation(detail.id, { status: next }));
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
      setDetail(await updateSupportConversation(detail.id, { assignee: value ? Number(value) : null }));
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
      setDetail(await replySupportConversation(detail.id, reply.trim()));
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
    <div className="admin-messages admin-support">
      <SectionHeader eyebrow="پشتیبانی مشتریان / ONYX SHOP" title="گفتگوهای زنده" />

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
              {tab.value === "waiting" && data && data.unanswered > 0 && (
                <span className="admin-tab-count">{data.unanswered}</span>
              )}
            </button>
          ))}
        </div>
        <label className="admin-search">
          <span className="sr-only">جستجو در گفتگوها</span>
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="جستجو در نام، شماره تماس یا متن…"
          />
          <button type="button" className="admin-secondary-button" onClick={() => void load()}>
            <ArrowClockwise size={15} aria-hidden="true" /> جستجو
          </button>
        </label>
        <label className="admin-support-filter">
          <span className="sr-only">فیلتر بخش</span>
          <select
            value={department}
            onChange={(event) => {
              setDepartment(event.target.value);
              setPage(1);
            }}
          >
            <option value="">همه بخش‌ها</option>
            {supportDepartments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {!error && !data && <LoadingState label="در حال خواندن گفتگوها…" />}
      {!error && data && data.conversations.length === 0 && (
        <EmptyState
          title="گفتگویی وجود ندارد."
          hint="گفتگوهای مشتریان از دکمهٔ پشتیبانی فروشگاه اینجا نمایش داده می‌شوند."
        />
      )}

      {!error && data && data.conversations.length > 0 && (
        <div className="admin-messages-grid">
          <div className="admin-message-list">
            {data.conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                className={`admin-message-item ${selectedId === conversation.id ? "is-active" : ""} ${
                  conversation.admin_unread ? "is-unread" : ""
                }`}
                onClick={() => void openConversation(conversation.id)}
              >
                <span className="admin-message-avatar" aria-hidden="true">
                  {(conversation.name || "؟").trim().charAt(0)}
                </span>
                <span className="admin-message-main">
                  <span className="admin-message-top">
                    <strong>{conversation.name || "مهمان"}</strong>
                    <span className="admin-message-date">{formatDate(conversation.last_message_at)}</span>
                  </span>
                  <span className="admin-message-subject">
                    {conversation.department_label}
                    {conversation.phone ? ` · ${conversation.phone}` : ""}
                  </span>
                  <span className="admin-message-preview">{conversation.last_message.slice(0, 90)}</span>
                </span>
                <span className="admin-message-badges">
                  <StatusPill
                    value={conversation.status}
                    label={statusLabels[conversation.status] ?? conversation.status}
                  />
                  {conversation.unread > 0 && (
                    <span className="admin-count-badge">{conversation.unread}</span>
                  )}
                </span>
              </button>
            ))}
          </div>

          <div className="admin-message-detail">
            {detailLoading && <LoadingState label="در حال بارگذاری گفتگو…" />}
            {!detailLoading && !detail && (
              <EmptyState title="یک گفتگو را انتخاب کنید." hint="برای مشاهدهٔ پیام‌ها و ارسال پاسخ، از فهرست گفتگوها انتخاب کنید." />
            )}
            {!detailLoading && detail && (
              <>
                <div className="admin-message-head">
                  <div>
                    <span className="admin-eyebrow">
                      {detail.phone ? <span dir="ltr">{detail.phone}</span> : detail.department_label}
                    </span>
                    <h3>{detail.name || "مهمان"}</h3>
                  </div>
                  <StatusPill value={detail.status} label={statusLabels[detail.status] ?? detail.status} />
                </div>

                <div className="admin-message-meta">
                  <span>
                    <UserCircle size={15} aria-hidden="true" /> {detail.department_label}
                  </span>
                  <span>{formatDate(detail.date_created)}</span>
                </div>

                <div className="admin-message-thread">
                  {detail.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`admin-message-bubble ${
                        message.role === "customer" ? "is-incoming" : "is-outgoing"
                      }`}
                    >
                      <div className="admin-message-bubble-meta">
                        <strong>{message.role === "customer" ? detail.name || "مشتری" : message.author}</strong>
                        <span>{formatDate(message.date)}</span>
                      </div>
                      <p>{message.body}</p>
                    </div>
                  ))}
                </div>

                <div className="admin-message-controls">
                  <label>
                    وضعیت
                    <select value={detail.status} onChange={(event) => void changeStatus(event.target.value)} disabled={busy}>
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    مسئول پیگیری
                    <select value={detail.assignee ?? ""} onChange={(event) => void assign(event.target.value)} disabled={busy}>
                      <option value="">بدون مسئول</option>
                      {(data?.assignees ?? []).map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.name}
                        </option>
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
                    {detail.status !== "closed" && (
                      <button
                        type="button"
                        className="admin-secondary-button"
                        onClick={() => void changeStatus("closed")}
                        disabled={busy}
                      >
                        <CheckCircle size={15} aria-hidden="true" /> بستن گفتگو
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
          <button
            type="button"
            className="admin-secondary-button"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            قبلی
          </button>
          <span>
            صفحه {page} از {data.total_pages}
          </span>
          <button
            type="button"
            className="admin-secondary-button"
            disabled={page >= data.total_pages}
            onClick={() => setPage((value) => value + 1)}
          >
            بعدی
          </button>
        </div>
      )}
    </div>
  );
}