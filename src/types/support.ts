export type SupportConversationStatus = "open" | "waiting" | "answered" | "closed";
export type SupportMessageRole = "customer" | "support";

export type SupportMessage = {
  id: string;
  role: SupportMessageRole;
  author: string;
  body: string;
  date: string;
};

export type SupportConversation = {
  id: string;
  department: string;
  department_label: string;
  status: SupportConversationStatus;
  name: string;
  phone: string;
  subject: string;
  assignee: string | null;
  assignee_name: string | null;
  /** Support replies the customer has not seen yet. */
  unread: number;
  /** Customer messages the admin has not opened yet. */
  admin_unread: boolean;
  last_message: string;
  last_message_at: string | null;
  last_message_role: SupportMessageRole;
  date_created: string;
  updated_at: string;
  messages: SupportMessage[];
};

export type SupportConversationSummary = Omit<SupportConversation, "messages">;

export type SupportAssignee = { id: string; name: string; email: string };

export type SupportConversationListPage = {
  conversations: SupportConversationSummary[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  unanswered: number;
  assignees: SupportAssignee[];
  departments: { id: string; label: string }[];
};