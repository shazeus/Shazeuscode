import "~/index.css";
import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { getLocalWallpaperSnapshot, startLocalWallpaper } from "../../localWallpaper";
import {
  PHOTO_WALLPAPER_STORAGE_KEY,
  startPhotoWallpaperPreference,
} from "../../photoWallpaperPreference";
import { applyThemePalette } from "../../themePalette";
import { LocalWallpaperSetting } from "./PhotoWallpaperSetting";

async function makePhoto() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 144;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#206576";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return new File([blob!], "landscape.png", { type: "image/png" });
}

it("keeps a personal photo in this profile and restores the theme scene when it is removed", async () => {
  const root = document.documentElement;
  const originalTheme = root.dataset.themeId;
  window.localStorage.setItem(PHOTO_WALLPAPER_STORAGE_KEY, '"hidden"');
  const stopPhoto = startPhotoWallpaperPreference(root);
  let stopLocal = startLocalWallpaper(root);
  try {
    await using screen = await render(
      <>
        <div data-scode-workspace="">
          <div data-scode-wallpaper="draft" />
        </div>
        <LocalWallpaperSetting />
      </>,
      { locale: "tr", router: false },
    );
    applyThemePalette("scode-lofi-rain", "light");
    const workspace = screen.container.querySelector("[data-scode-workspace]")!;
    const wallpaper = () => getComputedStyle(workspace, "::before").backgroundImage;
    await expect.poll(wallpaper).toMatch(/lofi-rain/);
    const stockWallpaper = wallpaper();
    const fileInput = screen.container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const choose = page.getByRole("button", { name: "Fotoğraf seç", exact: true });
    await expect.element(choose).not.toHaveAttribute("aria-disabled", "true");

    await userEvent.upload(fileInput, await makePhoto());
    const remove = page.getByRole("button", { name: "Fotoğrafı kaldır", exact: true });
    await expect.element(remove).toBeVisible();
    await expect.poll(wallpaper).toContain("blob:");
    expect(wallpaper()).not.toMatch(/lofi-rain/);
    expect(root.dataset.themeId).toBe("scode-lofi-rain");
    expect(root.dataset.scodePhotoWallpaper).toBe("standard");
    const firstUrl = getLocalWallpaperSnapshot().url;

    stopLocal();
    stopLocal = startLocalWallpaper(root);
    await expect.poll(() => getLocalWallpaperSnapshot().status).toBe("ready");
    expect(getLocalWallpaperSnapshot().url).toMatch(/^blob:/);
    expect(getLocalWallpaperSnapshot().url).not.toBe(firstUrl);
    await expect.poll(wallpaper).toContain("blob:");

    const intensity = page.getByRole("combobox", { name: "Fotoğraf yoğunluğu" });
    await intensity.click();
    await page.getByRole("option", { name: "Kapalı", exact: true }).click();
    await expect.poll(wallpaper).toBe(stockWallpaper);
    await intensity.click();
    await page.getByRole("option", { name: "Belirgin", exact: true }).click();
    await expect.poll(wallpaper).toContain("blob:");

    await userEvent.upload(fileInput, new File(["invalid"], "bad.png", { type: "image/png" }));
    await expect.element(page.getByRole("alert")).toBeVisible();
    expect(screen.container.querySelector('[role="alert"]')?.textContent).toContain(
      "Fotoğraf açılamadı.",
    );
    await expect.poll(wallpaper).toContain("blob:");
    await remove.click();
    await expect.element(choose).toHaveFocus();
    await expect.poll(wallpaper).toBe(stockWallpaper);

    stopLocal();
    stopLocal = startLocalWallpaper(root);
    await expect.poll(() => getLocalWallpaperSnapshot().status).toBe("ready");
    expect(getLocalWallpaperSnapshot().url).toBeNull();
    expect(wallpaper()).toBe(stockWallpaper);
  } finally {
    stopLocal();
    stopPhoto();
    window.localStorage.removeItem(PHOTO_WALLPAPER_STORAGE_KEY);
    delete root.dataset.scodePhotoWallpaper;
    applyThemePalette(originalTheme ?? "system");
  }
});
