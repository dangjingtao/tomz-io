import { useState } from "react";
import { shareFolioPage } from "@uichat-mira/folio/shell";
import { Share2 } from "lucide-react";

export default function ShareButton({ title, text, variant = "default" }: { title: string; text?: string; variant?: "default" | "weekly-mobile" }) {
  const [label, setLabel] = useState("分享");

  const handleShare = async () => {
    const result = await shareFolioPage({ title, text });
    if (result === "cancelled") return;
    setLabel({ shared: "已分享", copied: "链接已复制", failed: "分享失败" }[result]);
    window.setTimeout(() => setLabel("分享"), 1800);
  };

  return (
    <button
      className={variant === "weekly-mobile" ? "weekly-mobile-share-action" : "btn btn-secondary share-button"}
      type="button"
      onClick={handleShare}
      aria-label={label}
    >
      <Share2 size={15} strokeWidth={1.8} aria-hidden="true" />
      {label}
    </button>
  );
}
