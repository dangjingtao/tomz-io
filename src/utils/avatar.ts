import type { SyntheticEvent } from "react";
import { appBase } from "./paths";

function localAvatar(file: string) {
  return (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    if (image.dataset.avatarFallbackApplied) return;
    image.dataset.avatarFallbackApplied = "true";
    image.src = appBase + file;
  };
}

export const handleMiraAvatarError = localAvatar("mira-avatar.webp");
export const handleTomzAvatarError = localAvatar("tomz-avatar.png");
