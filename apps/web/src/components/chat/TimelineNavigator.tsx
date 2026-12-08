import type { TimestampFormat } from "@t3tools/contracts/settings";
import { threadErrorText } from "@t3tools/client-runtime/state/threads";
import { useGT, useLocale, useMessages } from "gt-react";
import {
  ChevronDownIcon,
  ClipboardCopyIcon,
  DownloadIcon,
  HistoryIcon,
  ListIcon,
} from "lucide-react";
import { useState } from "react";
import { writeTextToClipboard } from "~/hooks/useCopyToClipboard";
import { useStableCallback } from "~/hooks/useStableCallback";
import { cn } from "~/lib/utils";
import { formatDayAwareTimestamp } from "../../timestampFormat";
import { Button } from "../ui/button";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "../ui/menu";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { toastManager } from "../ui/toast";
import {
  downloadConversationTranscript,
  getConversationTranscriptCopy,
  type ConversationTranscript,
  type ConversationTranscriptCopy,
} from "./conversationTranscript";
import type { MessagesTimelineHistoryControls } from "./MessagesTimeline";
import { resolveTimelinePromptPreview, type TimelineMinimapItem } from "./timelineMinimapItems";

const PROMPTS_PER_PAGE = 24;

interface TimelineNavigatorProps {
  items: ReadonlyArray<TimelineMinimapItem>;
  currentItemId: string | null;
  historyControls: MessagesTimelineHistoryControls | undefined;
  timestampFormat: TimestampFormat;
  onSelect: (item: TimelineMinimapItem) => void;
  readTranscript?:
    | ((copy: ConversationTranscriptCopy) => ConversationTranscript | null)
    | undefined;
}

export function TimelineNavigator(props: TimelineNavigatorProps) {
  const gt = useGT();
  const label = gt`Conversation`;
  if (props.items.length === 0 && !props.historyControls?.hasMoreHistory && !props.readTranscript) {
    return null;
  }

  return (
    <Menu>
      <SharedTooltipTrigger
        render={
          <MenuTrigger
            aria-label={label}
            render={<Button size="icon" variant="ghost-muted" />}
            className="[-webkit-app-region:no-drag]"
          />
        }
        label={label}
      >
        <ListIcon aria-hidden />
      </SharedTooltipTrigger>
      <MenuPopup align="end" aria-label={label} className="w-88">
        <TimelineNavigatorItems {...props} />
      </MenuPopup>
    </Menu>
  );
}

function TimelineNavigatorItems({
  items,
  currentItemId,
  historyControls,
  timestampFormat,
  onSelect,
  readTranscript,
}: TimelineNavigatorProps) {
  const gt = useGT();
  const messages = useMessages();
  const transcriptCopy = getConversationTranscriptCopy(useLocale());
  const [visibleCount, setVisibleCount] = useState(PROMPTS_PER_PAGE);
  const visibleItems = items.slice(-visibleCount).reverse();
  const showMore = items.length > visibleCount;
  const historyError = historyControls?.error;
  const selectItem = useStableCallback((id: string) => {
    const item = items.find((entry) => entry.id === id);
    if (item) onSelect(item);
  });
  const copyTranscript = () => {
    const transcript = readTranscript?.(transcriptCopy);
    if (!transcript) {
      toastManager.add({ type: "error", title: transcriptCopy.failed });
      return;
    }
    void writeTextToClipboard(transcript.markdown).then(
      () => toastManager.add({ type: "success", title: transcriptCopy.copied }),
      (error: unknown) =>
        toastManager.add({
          type: "error",
          title: transcriptCopy.failed,
          description: error instanceof Error ? error.message : undefined,
        }),
    );
  };
  const downloadTranscript = () => {
    const transcript = readTranscript?.(transcriptCopy);
    if (!transcript) {
      toastManager.add({ type: "error", title: transcriptCopy.downloadFailed });
      return;
    }
    try {
      downloadConversationTranscript(transcript);
    } catch (error) {
      toastManager.add({
        type: "error",
        title: transcriptCopy.downloadFailed,
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <>
      {readTranscript ? (
        <>
          <MenuItem density="touch" onClick={copyTranscript}>
            <ClipboardCopyIcon aria-hidden />
            <span className="min-w-0 wrap-anywhere">{transcriptCopy.action}</span>
          </MenuItem>
          <MenuItem density="touch" onClick={downloadTranscript}>
            <DownloadIcon aria-hidden />
            <span className="min-w-0 wrap-anywhere">{transcriptCopy.download}</span>
          </MenuItem>
          {visibleItems.length > 0 || historyControls?.hasMoreHistory ? <MenuSeparator /> : null}
        </>
      ) : null}
      {visibleItems.map((item) => (
        <TimelineNavigatorItem
          key={item.id}
          id={item.id}
          text={item.userText}
          createdAt={item.createdAt}
          current={item.id === currentItemId}
          timestampFormat={timestampFormat}
          onSelect={selectItem}
        />
      ))}
      {visibleItems.length > 0 && (showMore || historyControls?.hasMoreHistory || historyError) ? (
        <MenuSeparator />
      ) : null}
      {showMore ? (
        <MenuItem
          closeOnClick={false}
          density="touch"
          onClick={() => setVisibleCount((count) => count + PROMPTS_PER_PAGE)}
        >
          <ChevronDownIcon aria-hidden />
          {gt`Show more`}
        </MenuItem>
      ) : historyControls?.hasMoreHistory ? (
        <MenuItem
          closeOnClick={false}
          density="touch"
          disabled={historyControls.loading}
          onClick={() => {
            setVisibleCount((count) => count + PROMPTS_PER_PAGE);
            historyControls.onLoadEarlier();
          }}
        >
          <HistoryIcon aria-hidden />
          {historyControls.loading ? gt`Loading earlier turns…` : gt`Load earlier turns`}
        </MenuItem>
      ) : null}
      {historyError ? (
        <p role="status" className="px-2 py-1.5 text-xs text-muted-foreground wrap-anywhere">
          {threadErrorText(historyError, messages)}
        </p>
      ) : null}
    </>
  );
}

function TimelineNavigatorItem(props: {
  id: string;
  text: string | null;
  createdAt: string;
  current: boolean;
  timestampFormat: TimestampFormat;
  onSelect: (id: string) => void;
}) {
  const gt = useGT();
  const messages = useMessages();
  const preview = resolveTimelinePromptPreview(props.text) ?? gt`User message`;
  const timestamp = formatDayAwareTimestamp(
    props.createdAt,
    props.timestampFormat,
    undefined,
    undefined,
    messages,
  );

  return (
    <MenuItem
      label={preview}
      aria-label={gt`Jump to message: ${{ text: preview }}`}
      aria-description={timestamp || undefined}
      aria-current={props.current ? "location" : undefined}
      onClick={() => props.onSelect(props.id)}
      density="touch"
    >
      <span
        aria-hidden
        className={cn("size-1.5 shrink-0 rounded-full", props.current && "bg-primary")}
      />
      <span className="min-w-0 flex-1 truncate" dir="auto">
        {preview}
      </span>
      <time
        dateTime={props.createdAt}
        className="max-w-36 shrink-0 truncate text-xs text-muted-foreground tabular-nums"
      >
        {timestamp}
      </time>
    </MenuItem>
  );
}
