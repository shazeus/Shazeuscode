import { useLocale } from "gt-react";
import { StarIcon } from "lucide-react";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { getThemeGalleryCopy } from "./themeGallery";

export function ThemeFavoriteButton({
  label,
  favorite,
  onToggle,
  overlay = false,
}: {
  label: string;
  favorite: boolean;
  onToggle: () => void;
  overlay?: boolean;
}) {
  const copy = getThemeGalleryCopy(useLocale());
  return (
    <SharedTooltipTrigger
      label={favorite ? copy.removeFavorite : copy.addFavorite}
      render={
        <Button
          aria-label={copy.favoriteTheme(label)}
          aria-pressed={favorite}
          size={overlay ? "icon-sm" : "icon-xs"}
          variant={overlay ? "overlay" : favorite ? "secondary" : "ghost"}
          onClick={(event) => {
            event.stopPropagation();
            onToggle();
          }}
        >
          <StarIcon className={favorite ? "fill-current" : undefined} />
        </Button>
      }
    />
  );
}
