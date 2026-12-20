import { createRoot } from "react-dom/client";
import { FolioPwaUpdatePrompt } from "@uichat-mira/folio/pwa/react";

const mount = document.createElement("div");
document.body.append(mount);
createRoot(mount).render(
  <FolioPwaUpdatePrompt
    message="有新内容，读完这一页再更新也可以。"
    confirmLabel="更新网站"
    dismissLabel="稍后"
  />,
);
