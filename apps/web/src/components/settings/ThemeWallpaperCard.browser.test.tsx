import "~/index.css";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import {
  ILLUSTRATED_WALLPAPER_STORAGE_KEY,
  PHOTO_WALLPAPER_STORAGE_KEY,
  startWallpaperPreferences,
} from "../../photoWallpaperPreference";
import { applyThemePalette, getThemeDefinition } from "../../themePalette";
import { ThemeWallpaperCard } from "./ThemeWallpaperCard";
import { getThemeArtwork } from "./themeGallery";
import { ThemeLibrary } from "./ThemeSettings";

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

it("tries photo intensity in the sample chat and saves it only on request", async () => {
  const gallery = ["scode-obsidyen", "scode-lagun"].map((id) => ({
    theme: getThemeDefinition(id)!,
    artwork: getThemeArtwork(id)!,
  }));
  const root = document.documentElement;
  const stopPreference = startWallpaperPreferences(root);
  const applyTheme = vi.fn(() => true);

  try {
    await using _screen = await render(
      <ThemeWallpaperCard
        activeModes={[]}
        entry={gallery[0]!}
        favorite={{ active: false, toggle() {} }}
        gallery={gallery}
        initialAppearance="light"
        onDuplicate={() => {}}
        onUse={applyTheme}
        onUseMode={applyTheme}
      />,
      { locale: "tr" },
    );
    const trigger = page.getByRole("button", { name: "Scode Obsidyen temasını önizle" });
    const dialog = page.getByRole("dialog");
    const chat = dialog.getByRole("button", { name: "Sohbet", exact: true });
    const wallpaper = dialog.getByRole("button", { name: "Duvar kâğıdı", exact: true });
    const select = dialog.getByRole("combobox", { name: "Önizleme yoğunluğu" });
    const save = dialog.getByRole("button", { name: "Cihaza kaydet" });
    const opacity = () => {
      const layer = document.querySelector("[data-scode-wallpaper-preview]");
      return layer ? getComputedStyle(layer).opacity : null;
    };
    const changeLevel = async (label: string) => {
      await select.click();
      await page.getByRole("option", { name: label, exact: true }).click();
    };

    await trigger.click();
    await expect.element(select).not.toBeInTheDocument();
    await chat.click();
    await changeLevel("Hafif");
    await expect.poll(opacity).toBe("0.52");
    expect(root.dataset.scodePhotoWallpaper).toBe("standard");
    expect(window.localStorage.getItem(PHOTO_WALLPAPER_STORAGE_KEY)).toBeNull();

    await userEvent.keyboard("{ArrowRight}");
    await expect.element(dialog.getByRole("heading", { name: "Scode Obsidyen" })).toBeVisible();
    await dialog.getByRole("button", { name: "Sonraki duvar kâğıdı" }).click();
    await expect.element(dialog.getByRole("heading", { name: "Scode Lagün" })).toBeVisible();
    await expect.poll(opacity).toBe("0.52");
    await wallpaper.click();
    await expect.element(select).not.toBeInTheDocument();
    await expect.poll(opacity).toBeNull();

    await userEvent.keyboard("{Escape}");
    await expect.element(dialog).not.toBeInTheDocument();
    await trigger.click();
    await chat.click();
    await expect.poll(opacity).toBe("1");
    await expect.element(save).not.toBeInTheDocument();

    await changeLevel("Kapalı");
    await expect.poll(opacity).toBe("0");
    await save.click();
    expect(root.dataset.scodePhotoWallpaper).toBe("hidden");
    expect(window.localStorage.getItem(PHOTO_WALLPAPER_STORAGE_KEY)).toBe('"hidden"');
    await expect.element(select).toHaveFocus();
    await changeLevel("Standart");
    await expect.poll(opacity).toBe("1");
    expect(root.dataset.scodePhotoWallpaper).toBe("hidden");
    expect(applyTheme).not.toHaveBeenCalled();
  } finally {
    stopPreference();
    window.localStorage.removeItem(PHOTO_WALLPAPER_STORAGE_KEY);
    delete root.dataset.scodePhotoWallpaper;
    delete root.dataset.scodeIllustratedWallpaper;
  }
});

it("previews illustrated wallpaper intensity and applies it to the workspace independently of photos", async () => {
  const entry = {
    theme: getThemeDefinition("scode-aquarium")!,
    artwork: getThemeArtwork("scode-aquarium")!,
  };
  const root = document.documentElement;
  const originalTheme = root.dataset.themeId;
  const stopPreference = startWallpaperPreferences(root);
  try {
    await using screen = await render(
      <>
        <div data-scode-workspace="">
          <div data-scode-wallpaper="thread" />
        </div>
        <ThemeWallpaperCard
          activeModes={[]}
          entry={entry}
          favorite={{ active: false, toggle() {} }}
          gallery={[entry]}
          initialAppearance="dark"
          onDuplicate={() => {}}
          onUse={() => false}
          onUseMode={() => false}
        />
      </>,
    );
    applyThemePalette(entry.theme.id, "dark");
    const workspace = screen.container.querySelector("[data-scode-workspace]")!;
    const workspaceBackdrop = () => getComputedStyle(workspace, "::before");
    const previewBackdrop = () => {
      const element = document.querySelector("[data-scode-illustration-chat-preview]")!;
      return getComputedStyle(element, "::before").backgroundImage;
    };
    await page.getByRole("button", { name: "Preview Scode Akvaryum" }).click();
    const dialog = page.getByRole("dialog");
    const select = dialog.getByRole("combobox", { name: "Preview intensity" });
    await dialog.getByRole("button", { name: "Chat", exact: true }).click();
    const standardPreview = previewBackdrop();
    expect(standardPreview).toContain("aquarium");
    const standardWorkspace = workspaceBackdrop().backgroundImage;
    expect(standardWorkspace).toContain("aquarium");

    await select.click();
    await page.getByRole("option", { name: "Vivid", exact: true }).click();
    await expect.poll(previewBackdrop).not.toBe(standardPreview);
    expect(workspaceBackdrop().backgroundImage).toBe(standardWorkspace);
    expect(window.localStorage.getItem(ILLUSTRATED_WALLPAPER_STORAGE_KEY)).toBeNull();

    await dialog.getByRole("button", { name: "Save on this device" }).click();
    await expect.poll(() => workspaceBackdrop().backgroundImage).not.toBe(standardWorkspace);
    expect(root.dataset.scodeIllustratedWallpaper).toBe("vivid");
    expect(root.dataset.scodePhotoWallpaper).toBe("standard");

    await select.click();
    await page.getByRole("option", { name: "Off", exact: true }).click();
    await dialog.getByRole("button", { name: "Save on this device" }).click();
    await expect.poll(() => workspaceBackdrop().content).toBe("none");
    expect(root.dataset.scodePhotoWallpaper).toBe("standard");
  } finally {
    stopPreference();
    window.localStorage.removeItem(ILLUSTRATED_WALLPAPER_STORAGE_KEY);
    delete root.dataset.scodePhotoWallpaper;
    delete root.dataset.scodeIllustratedWallpaper;
    applyThemePalette(originalTheme ?? "system");
  }
});

it("finds animated and still pixel art without counting the same theme twice", async () => {
  await using screen = await render(
    <ThemeLibrary
      appearanceMode="dark"
      customThemes={[]}
      initialAppearance="dark"
      isImportOpen={false}
      onImportOpenChange={() => {}}
      refreshTheme={() => {}}
      setAppearanceMode={() => true}
      setTheme={() => true}
      setThemeHalf={() => true}
      theme="dark"
      themeHalves={null}
    />,
    { locale: "tr" },
  );
  const cafe = screen.getByRole("button", { name: "Scode Piksel Kafe temasını önizle" });
  await screen.getByRole("button", { name: "Piksel sanatı", exact: true }).click();
  await expect.element(cafe).toBeInTheDocument();
  await expect
    .element(screen.getByRole("button", { name: "Scode Orman Yolu temasını önizle" }))
    .toBeInTheDocument();
  await expect
    .element(screen.getByRole("button", { name: "Scode Akvaryum temasını önizle" }))
    .not.toBeInTheDocument();

  await screen.getByRole("searchbox", { name: "Tema ara" }).fill("piksel kafe");
  await expect.element(screen.getByText("1 tema bulundu", { exact: true })).toBeVisible();
  await screen.getByRole("button", { name: "Tüm temalar", exact: true }).click();
  await expect.element(screen.getByText("1 tema bulundu", { exact: true })).toBeVisible();
  await expect.element(cafe).toBeInTheDocument();
});
