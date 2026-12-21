import { Link, useLocation } from "react-router-dom";
import { allDocs } from "../../content/publication-data";
import { appBase } from "../../utils/paths";
import { ArticlePage } from "../blog/BlogPages";
import { WeeklyListPage } from "./WeeklyPages";

export default function WeeklyPublication() {
  const { pathname } = useLocation();
  if (pathname === "/weekly") return <WeeklyListPage docs={allDocs} base={appBase} />;
  const doc = allDocs.find((d) => d.root === "weekly" && d.path === pathname);
  if (doc)
    return (
      <main className="writing-page">
        <ArticlePage doc={doc} />
      </main>
    );
  return (
    <main className="writing-page journal-archive">
      <p>这一页还没有出刊。</p>
      <Link to="/weekly">← 返回见π</Link>
    </main>
  );
}
