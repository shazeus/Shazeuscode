import "~/index.css";
import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import {
  getLocalWallpaperSnapshot,
  setLocalWallpaper,
  setLocalWallpaperPosition,
  startLocalWallpaper,
} from "../../localWallpaper";
import {
  PHOTO_WALLPAPER_STORAGE_KEY,
  startWallpaperPreferences,
} from "../../photoWallpaperPreference";
import { applyThemePalette } from "../../themePalette";
import { LocalWallpaperSetting } from "./PhotoWallpaperSetting";

async function makePhoto(type = "image/png") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 144;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#206576";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#8b914b";
  context.fillRect(0, 0, canvas.width / 2, canvas.height / 2);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type));
  return new File([blob!], `landscape.${type === "image/webp" ? "webp" : "png"}`, { type });
}

it("previews and saves the crop, keeps it when hidden, and restores the theme scene on removal", async () => {
  const root = document.documentElement;
  const originalTheme = root.dataset.themeId;
  window.localStorage.setItem(PHOTO_WALLPAPER_STORAGE_KEY, '"hidden"');
  const stopPhoto = startWallpaperPreferences(root);
  let stopLocal = startLocalWallpaper(root);
  try {
    await using screen = await render(
      <>
        <div className="h-64" data-scode-workspace="">
          <div data-scode-wallpaper="draft" />
        </div>
        <div className="@container/theme-library max-w-2xl">
          <LocalWallpaperSetting />
        </div>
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
    const position = () => getComputedStyle(workspace, "::before").backgroundPosition;
    const cropSummary = page.getByText("Kadrajı ayarla", { exact: true });
    await cropSummary.click();
    const horizontal = page.getByRole("slider", { name: "Yatay odak" });
    const vertical = page.getByRole("slider", { name: "Dikey odak" });
    const preview = screen.getByRole("figure", { name: "Kadraj önizlemesi" });
    const cropPreview = () =>
      getComputedStyle(preview.element().querySelector("img")!).objectPosition;
    await expect.element(horizontal).toHaveValue("50");
    await expect.element(vertical).toHaveValue("50");
    expect(cropPreview()).toBe("50% 50%");

    (horizontal.element() as HTMLInputElement).focus();
    await userEvent.keyboard("{Home}{ArrowRight}");
    (vertical.element() as HTMLInputElement).focus();
    await userEvent.keyboard("{End}{ArrowDown}");
    await expect.poll(cropPreview).toBe("1% 99%");
    expect(position()).toMatch(/50% 50%$/);
    const saveCrop = page.getByRole("button", { name: "Kadrajı kaydet", exact: true });
    await saveCrop.click();
    await expect.poll(position).toMatch(/1% 99%$/);
    expect(getLocalWallpaperSnapshot().url).toBe(firstUrl);
    (workspace as HTMLElement).style.height = "360px";
    await expect
      .poll(() => {
        const { width, height } = preview.element().getBoundingClientRect();
        return width / height;
      })
      .toBeCloseTo(workspace.getBoundingClientRect().width / 360, 2);
    expect(position()).toMatch(/1% 99%$/);

    stopLocal();
    stopLocal = startLocalWallpaper(root);
    await expect.poll(() => getLocalWallpaperSnapshot().status).toBe("ready");
    expect(getLocalWallpaperSnapshot().url).toMatch(/^blob:/);
    expect(getLocalWallpaperSnapshot().url).not.toBe(firstUrl);
    await expect.poll(wallpaper).toContain("blob:");
    await expect.poll(position).toMatch(/1% 99%$/);
    await cropSummary.click();
    await expect.element(horizontal).toHaveValue("1");
    await expect.element(vertical).toHaveValue("99");
    expect(cropPreview()).toBe("1% 99%");

    const intensity = page.getByRole("combobox", { name: "Fotoğraf yoğunluğu" });
    await intensity.click();
    await page.getByRole("option", { name: "Kapalı", exact: true }).click();
    await expect.poll(wallpaper).toBe(stockWallpaper);
    await intensity.click();
    await page.getByRole("option", { name: "Belirgin", exact: true }).click();
    await expect.poll(wallpaper).toContain("blob:");
    await expect.poll(position).toMatch(/1% 99%$/);

    await page.getByRole("button", { name: "Ortala", exact: true }).click();
    expect(cropPreview()).toBe("50% 50%");
    expect(position()).toMatch(/1% 99%$/);

    await userEvent.upload(fileInput, new File(["invalid"], "bad.png", { type: "image/png" }));
    await expect.element(page.getByRole("alert")).toBeVisible();
    expect(screen.container.querySelector('[role="alert"]')?.textContent).toContain(
      "Fotoğraf açılamadı.",
    );
    await expect.poll(wallpaper).toContain("blob:");
    expect(position()).toMatch(/1% 99%$/);
    await remove.click();
    await expect.element(choose).toHaveFocus();
    await expect.poll(wallpaper).toBe(stockWallpaper);
    expect(root.style.getPropertyValue("--scode-local-wallpaper-position")).toBe("");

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
    delete root.dataset.scodeIllustratedWallpaper;
    applyThemePalette(originalTheme ?? "system");
  }
});

it("opens an older Blob record at center and retains its crop once saved", async () => {
  const photo = await makePhoto("image/webp");
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("shazeuscode:local-wallpaper", 1);
    request.addEventListener("upgradeneeded", () => request.result.createObjectStore("images"));
    request.addEventListener("error", () => reject(request.error));
    request.addEventListener("success", () => {
      const database = request.result;
      const transaction = database.transaction("images", "readwrite");
      transaction.objectStore("images").put(photo.slice(0, photo.size, photo.type), "workspace");
      transaction.addEventListener("complete", () => resolve());
      transaction.addEventListener("abort", () => reject(transaction.error));
      database.close();
    });
  });

  const root = document.documentElement;
  let stop = startLocalWallpaper(root);
  try {
    await expect.poll(() => getLocalWallpaperSnapshot().status).toBe("ready");
    const { url, position } = getLocalWallpaperSnapshot();
    expect(position).toEqual({ x: 50, y: 50 });
    expect(url).toMatch(/^blob:/);
    expect(await setLocalWallpaperPosition(url!, { x: 80, y: 10 })).toBe(true);

    stop();
    stop = startLocalWallpaper(root);
    await expect.poll(() => getLocalWallpaperSnapshot().status).toBe("ready");
    expect(getLocalWallpaperSnapshot().position).toEqual({ x: 80, y: 10 });
    expect(await setLocalWallpaper(await makePhoto())).toBe(true);
    expect(getLocalWallpaperSnapshot().position).toEqual({ x: 50, y: 50 });
  } finally {
    await setLocalWallpaper(null);
    stop();
  }
});
