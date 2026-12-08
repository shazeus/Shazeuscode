import { isThreadMoveMessage } from "@t3tools/contracts";
import type { ThreadHistoryMeta } from "@t3tools/client-runtime/state/threads";
import { resolveUserMessagePresentation } from "@t3tools/client-runtime/user-message";
import { renderAssistantCitationsAsText } from "@t3tools/shared/assistantCitations";
import { upgradeLegacyContextMessage } from "@t3tools/shared/composerContextLegacy";
import { replaceComposerContextReferences } from "@t3tools/shared/composerContextReferences";
import { composerFileLinksToPlainText } from "@t3tools/shared/composerInlineTokens";
import { renderCodexDirectivesForCopy } from "~/markdown/markdownText";
import type { MessagesTimelineRow } from "./MessagesTimeline.logic";

const transcriptCopy = {
  en: {
    action: "Copy shown messages as Markdown",
    download: "Download shown messages as Markdown",
    copied: "Shown messages copied as Markdown",
    failed: "Could not copy the conversation",
    downloadFailed: "Could not start the Markdown download",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getConversationTranscriptCopy selects the localized text.
    title: "Conversation",
    user: "User",
    assistant: "Assistant",
    scope: "Text from loaded, visible user messages and completed assistant replies.",
    incomplete: "Some of the conversation history is still missing.",
  },
  tr: {
    action: "Görünen mesajları Markdown olarak kopyala",
    download: "Görünen mesajları Markdown olarak indir",
    copied: "Görünen mesajlar Markdown olarak kopyalandı",
    failed: "Konuşma kopyalanamadı",
    downloadFailed: "Markdown indirme başlatılamadı",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- getConversationTranscriptCopy selects the localized text.
    title: "Konuşma",
    user: "Kullanıcı",
    assistant: "Asistan",
    scope: "Yüklenmiş ve görünür kullanıcı mesajlarının ve tamamlanmış asistan yanıtlarının metni.",
    incomplete: "Konuşma geçmişinin bir bölümü henüz yüklenmedi.",
  },
};

export function getConversationTranscriptCopy(locale: string) {
  return locale.startsWith("tr") ? transcriptCopy.tr : transcriptCopy.en;
}

export type ConversationTranscriptCopy = ReturnType<typeof getConversationTranscriptCopy>;

export interface ConversationTranscript {
  readonly filename: string;
  readonly markdown: string;
}

export interface ConversationTranscriptSource {
  title: string;
  history: Pick<ThreadHistoryMeta, "hasMoreHistory" | "loading" | "error" | "gaps">;
  syncing: boolean;
  hasDeferredTurns: boolean;
}

function conversationMessage(row: MessagesTimelineRow, workflowOpeningId: string | undefined) {
  if (row.kind !== "message") return null;
  const { message } = row;
  const item = row.projectedItem?.item;
  if (item?.status !== "completed" || message.streaming || !message.text.trim()) return null;

  if (item.type === "assistant_message" && message.role === "assistant") {
    return !item.textOmitted &&
      item.delivery === undefined &&
      (item.phase === undefined || item.phase === "final_answer")
      ? { role: "assistant" as const, text: message.text }
      : null;
  }

  if (
    item.type !== "user_message" ||
    message.role !== "user" ||
    item.textOmitted ||
    item.workflowScript !== undefined ||
    message.id === workflowOpeningId ||
    isThreadMoveMessage(message)
  ) {
    return null;
  }

  const presentation = resolveUserMessagePresentation(message);
  return presentation.attribution === null || presentation.attribution === "guest"
    ? { role: "user" as const, text: presentation.text, context: message.context }
    : null;
}

export function hasConversationTranscriptText(
  rows: ReadonlyArray<MessagesTimelineRow>,
  workflowOpeningId: string | undefined,
) {
  return rows.some((row) => messageForTranscript(row, workflowOpeningId) !== null);
}

function messageForTranscript(row: MessagesTimelineRow, workflowOpeningId: string | undefined) {
  const message = conversationMessage(row, workflowOpeningId);
  if (message === null) return null;
  const sourceText =
    message.role === "assistant"
      ? renderCodexDirectivesForCopy(message.text)
      : composerFileLinksToPlainText(
          replaceComposerContextReferences(
            message.context === undefined
              ? upgradeLegacyContextMessage(message.text).text
              : message.text,
            () => "",
          ),
        );
  const text = renderAssistantCitationsAsText(sourceText).trimEnd();
  return text.length > 0 ? { role: message.role, text } : null;
}

function conversationTranscriptFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+/, "");
  // 56 Unicode code points leave room for the prefix and extension within 255 UTF-8 bytes.
  const bounded = Array.from(slug).slice(0, 56).join("").replace(/-+$/, "");
  return bounded ? `conversation-${bounded}.md` : "conversation.md";
}

export function buildConversationTranscript(input: {
  rows: ReadonlyArray<MessagesTimelineRow>;
  source: ConversationTranscriptSource;
  workflowOpeningId: string | undefined;
  copy: ConversationTranscriptCopy;
}): ConversationTranscript | null {
  const { rows, source, copy, workflowOpeningId } = input;
  const messages = rows.flatMap((row) => {
    const message = messageForTranscript(row, workflowOpeningId);
    if (message === null) return [];
    const quote = message.text.split(/\r\n?|\n/).map((line) => (line ? `> ${line}` : ">"));
    return [`## ${copy[message.role]}\n\n${quote.join("\n")}`];
  });
  if (messages.length === 0) return null;

  const title = source.title
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/[\\`*_[\]{}()#+.!|~<>]/g, "\\$&");
  const { history } = source;
  const incomplete =
    source.syncing ||
    source.hasDeferredTurns ||
    history.hasMoreHistory ||
    history.loading ||
    history.error !== null ||
    (history.gaps?.length ?? 0) > 0;
  return {
    filename: conversationTranscriptFilename(source.title),
    markdown: [
      `# ${title || copy.title}`,
      incomplete ? `${copy.scope} ${copy.incomplete}` : copy.scope,
      ...messages,
      "",
    ].join("\n\n"),
  };
}

export function downloadConversationTranscript({
  filename,
  markdown,
}: ConversationTranscript): void {
  const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
  } finally {
    // Browser and desktop downloads may open the Blob after the click's task.
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}
