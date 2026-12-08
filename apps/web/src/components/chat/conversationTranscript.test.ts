import {
  GuestMessageId,
  MessageId,
  RuntimeRequestId,
  ScheduledTaskId,
  type OrchestrationV2TurnItem,
} from "@t3tools/contracts";
import {
  ATTACHMENT_ONLY_BOOTSTRAP_PROMPT,
  formatComposerContextReference,
  toComposerContextId,
} from "@t3tools/shared/composerContextReferences";
import { describe, expect, it } from "vite-plus/test";
import { deriveTimelineEntriesFromVisibleTurnItems } from "../../session-logic";
import { makeStreamingTimelineFixture } from "../../test-fixtures";
import { deriveMessagesTimelineRows } from "./MessagesTimeline.logic";
import {
  buildConversationTranscript,
  getConversationTranscriptCopy,
  hasConversationTranscriptText,
  type ConversationTranscriptSource,
} from "./conversationTranscript";

const source: ConversationTranscriptSource = {
  title: "Fix #parser\nnow",
  history: { hasMoreHistory: false, loading: false, error: null },
  syncing: false,
  hasDeferredTurns: false,
};

function timelineRows(items?: ReadonlyArray<OrchestrationV2TurnItem>) {
  const fixture = makeStreamingTimelineFixture("in-progress assistant message");
  const visibleTurnItems =
    items?.map((item, position) => ({
      item,
      position,
      sourceItemId: item.id,
      sourceThreadId: fixture.threadId,
      visibility: "local" as const,
    })) ?? fixture.visibleTurnItems;
  return deriveMessagesTimelineRows({
    timelineEntries: deriveTimelineEntriesFromVisibleTurnItems({
      visibleTurnItems,
      optimisticMessages: [],
    }),
    isWorking: false,
    supportsConversationRollback: false,
    turnDiffSummaries: [],
    expandedRunIds: new Set([fixture.historyRunId, fixture.runId]),
  });
}

describe("conversation transcript", () => {
  it("copies rendered human messages and completed answers while excluding non-conversation content", () => {
    const fixture = makeStreamingTimelineFixture("in-progress assistant message");
    const items = fixture.visibleTurnItems.map((row) => row.item);
    const user = items.find((item) => item.type === "user_message")!;
    const assistant = items.find((item) => item.type === "assistant_message")!;
    const followup = fixture.base("followup", fixture.runId, 8);
    const contextReference = formatComposerContextReference({
      contextId: toComposerContextId("private-attachment-context"),
      kind: "file",
      label: "private-attachment-name.txt",
    });
    const rows = timelineRows([
      ...items,
      {
        ...assistant,
        ...fixture.base("commentary", fixture.runId, 7),
        messageId: MessageId.make("commentary"),
        phase: "commentary",
        text: "private commentary",
      },
      {
        ...fixture.base("approval", fixture.runId, 7),
        type: "approval_request",
        requestId: RuntimeRequestId.make("approval"),
        requestKind: "command",
        prompt: "private approval prompt",
      },
      {
        ...fixture.base("notice", fixture.runId, 7),
        type: "system_notice",
        message: "private system notice",
      },
      {
        ...user,
        ...followup,
        messageId: MessageId.make("guest"),
        text: "Agent-facing guest wrapper",
        context: {
          version: 1,
          records: [],
          guest: {
            guestMessageId: GuestMessageId.make("guest-message:one"),
            name: "Guest Name",
            text: `Guest's own words ${contextReference}`,
          },
        },
      },
      {
        ...user,
        ...fixture.base("automation", fixture.runId, 9),
        messageId: MessageId.make("automation"),
        scheduledTaskId: ScheduledTaskId.make("schedule"),
        text: "private automation runbook",
      },
      {
        ...user,
        ...fixture.base("workflow", fixture.runId, 10),
        messageId: MessageId.make("workflow"),
        text: "private workflow opening",
      },
    ]);
    expect(
      buildConversationTranscript({
        rows,
        source,
        workflowOpeningId: "workflow",
        copy: getConversationTranscriptCopy("en"),
      }),
    ).toBe(
      "# Fix \\#parser now\n\n" +
        "Text from loaded, visible user messages and completed assistant replies.\n\n" +
        "## User\n\n> Inspect\n\n## Assistant\n\n> Done\n\n## User\n\n> Continue\n\n" +
        "## User\n\n> Guest's own words\n\n",
    );
  });

  it.each([
    { history: { ...source.history, hasMoreHistory: true } },
    {
      history: {
        ...source.history,
        gaps: [{ afterOrdinal: 2, ordinal: 4, seamItemId: "item", cursor: "opaque" }],
      },
    },
    { hasDeferredTurns: true },
    { syncing: true },
    { history: { ...source.history, error: "opaque error" } },
  ])(
    "marks unfinished history without including connection or pagination metadata (%j)",
    (partial) => {
      const transcript = buildConversationTranscript({
        rows: timelineRows(),
        source: { ...source, ...partial },
        workflowOpeningId: undefined,
        copy: getConversationTranscriptCopy("tr-TR"),
      });
      expect(transcript).toContain("Konuşma geçmişinin bir bölümü henüz yüklenmedi.");
      expect(transcript).toContain("## Asistan\n\n> Done");
      expect(transcript).not.toContain("opaque");
    },
  );

  it("offers no export for attachment-only prompts", () => {
    const fixture = makeStreamingTimelineFixture();
    const user = fixture.visibleTurnItems
      .map((row) => row.item)
      .find((item) => item.type === "user_message")!;
    const rows = timelineRows([{ ...user, text: ATTACHMENT_ONLY_BOOTSTRAP_PROMPT }]);
    expect(hasConversationTranscriptText(rows, undefined)).toBe(false);
    expect(
      buildConversationTranscript({
        rows,
        source,
        workflowOpeningId: undefined,
        copy: getConversationTranscriptCopy("en"),
      }),
    ).toBeNull();
  });
});
