import "~/index.css";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { getThemeDefinition } from "../../themePalette";
import { ThemeWallpaperCard } from "./ThemeWallpaperCard";
import { getThemeArtwork } from "./themeGallery";

it("compares wallpapers in the same view and applies the wallpaper currently previewed", async () => {
  const gallery = ["scode-aquarium", "scode-turtle-lagoon"].map((id) => ({
    theme: getThemeDefinition(id)!,
    artwork: getThemeArtwork(id)!,
  }));
  const applyBoth = vi.fn(() => true);
  const applyMode = vi.fn(() => true);
  await using _screen = await render(
    <ThemeWallpaperCard
      activeModes={[]}
      entry={gallery[0]!}
      favorite={{ active: false, toggle() {} }}
      gallery={gallery}
      initialAppearance="dark"
      onDuplicate={() => {}}
      onUse={applyBoth}
      onUseMode={applyMode}
    />,
  );

  const trigger = page.getByRole("button", { name: "Preview Scode Akvaryum" });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Chat", exact: true }).click();
  await dialog.getByRole("button", { name: "Light", exact: true }).click();
  await dialog.getByRole("button", { name: "Next wallpaper" }).click();
  await expect
    .element(dialog.getByRole("heading", { name: "Scode Kaplumbağa Lagünü" }))
    .toBeVisible();
  await expect
    .element(dialog.getByRole("button", { name: "Chat", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  await expect
    .element(dialog.getByRole("button", { name: "Light", exact: true }))
    .toHaveAttribute("aria-pressed", "true");

  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(dialog.getByRole("heading", { name: "Scode Akvaryum" })).toBeVisible();
  await userEvent.keyboard("{ArrowLeft}");
  await expect
    .element(dialog.getByRole("heading", { name: "Scode Kaplumbağa Lagünü" }))
    .toBeVisible();

  expect(applyMode).not.toHaveBeenCalled();
  await dialog.getByRole("button", { name: "Apply to light mode" }).click();
  expect(applyMode).toHaveBeenCalledExactlyOnceWith("light", "scode-turtle-lagoon");
  expect(applyBoth).not.toHaveBeenCalled();
  await expect.element(dialog).not.toBeInTheDocument();

  await trigger.click();
  await expect.element(dialog.getByRole("heading", { name: "Scode Akvaryum" })).toBeVisible();
  await expect
    .element(dialog.getByRole("button", { name: "Wallpaper", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
});
