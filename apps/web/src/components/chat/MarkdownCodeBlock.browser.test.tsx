import { expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import "../../index.css";

import { ensureClientSettingsHydrated } from "../../hooks/useSettings";
import { MarkdownCodeBlock } from "./MarkdownCodeBlock";

it("copies a fenced command without the fence's closing newline", async () => {
  await ensureClientSettingsHydrated();
  await using screen = await render(
    <MarkdownCodeBlock
      code={"sudo pacman -S patchelf\n"}
      language="bash"
      fenceTitle={null}
      theme="light"
      isStreaming={false}
    >
      <pre>
        <code>sudo pacman -S patchelf</code>
      </pre>
    </MarkdownCodeBlock>,
    { router: false }, // The code block reads no route state.
  );
  using write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
  await screen.getByRole("button", { name: "Copy code" }).click();
  await vi.waitFor(() => expect(write).toHaveBeenCalledWith("sudo pacman -S patchelf"));
});

it("keyboard-scrolls unwrapped code on a narrow lane without replacing or altering its source", async () => {
  await ensureClientSettingsHydrated();
  const source = `  const value = "${"x".repeat(300)}";\n\n  value;`;
  const fenceTitle = "src/long-line.ts";
  await using screen = await render(
    <div className="chat-markdown w-60">
      <MarkdownCodeBlock
        code={`${source}\n`}
        language="typescript"
        fenceTitle={fenceTitle}
        theme="light"
        isStreaming={false}
      >
        <pre data-testid="fenced-source">
          <code>{source}</code>
        </pre>
      </MarkdownCodeBlock>
    </div>,
    { router: false }, // The code block reads no route state.
  );
  using write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
  const wrap = screen.getByRole("button", { name: "Wrap lines" });
  const before = screen.getByTestId("fenced-source").element();
  await expect.element(wrap).toHaveAttribute("aria-pressed", "true");
  await wrap.click();
  await expect.element(wrap).toHaveAttribute("aria-pressed", "false");
  const viewport = screen.getByRole("region", { name: fenceTitle }).element() as HTMLElement;
  expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth);
  viewport.focus();
  await userEvent.keyboard("{ArrowRight}");
  await vi.waitFor(() => expect(viewport.scrollLeft).toBeGreaterThan(0));
  expect(screen.getByTestId("fenced-source").element()).toBe(before);
  await screen.getByRole("button", { name: "Copy code" }).click();
  await vi.waitFor(() => expect(write).toHaveBeenCalledWith(source));
});
