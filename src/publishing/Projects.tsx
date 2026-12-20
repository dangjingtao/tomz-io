import type { Doc } from "../content/publication";
import { Authors, DateLine, useLibrary } from "./Site";

export function ProjectLinks({ doc }: { doc: Doc }) {
  const { projectInfo, href } = useLibrary();
  const project = projectInfo.get(doc);
  if (!project) return null;
  const { website, repository, entries } = project;
  return (
    <div className="project-links">
      {(website || repository) && (
        <nav className="project-sites" aria-label={doc.title + " · 外部链接"}>
          {website && (
            <a href={website}>
              官网 <span aria-hidden="true">↗</span>
            </a>
          )}
          {repository && (
            <a href={repository}>
              GitHub <span aria-hidden="true">↗</span>
            </a>
          )}
        </nav>
      )}
      {!!entries.length && (
        <details>
          <summary>项目手记 · {entries.length} 篇</summary>
          <ol>
            {entries.map((entry) => (
              <li key={entry.path}>
                <a href={href(entry.path)}>{entry.title}</a>
                <div className="metadata">
                  <Authors doc={entry} />
                  <DateLine doc={entry} />
                  {entry.root === "blogs" && <span>{entry.group}</span>}
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

export function ProjectReferences({ doc }: { doc: Doc }) {
  const { projectBacklinks, href } = useLibrary();
  const projects = projectBacklinks.get(doc);
  if (!projects?.length || doc.root === "projects") return null;
  return (
    <nav className="project-sources related-writing" aria-label="文中项目">
      <h2>文中项目</h2>
      <ul>
        {projects.map((project) => (
          <li key={project.path}>
            <a href={href(project.path)}>{project.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Projects() {
  const { projects, href } = useLibrary();
  return (
    <>
      <header className="collection-head">
        <h1>项目</h1>
        <p>一些已经做出来的东西，和那些让我改变主意的时刻。</p>
      </header>
      {projects.map((doc) => (
        <article className="project" key={doc.path}>
          <h2>
            <a href={href(doc.path)}>{doc.title}</a>
          </h2>
          <div className="metadata">
            <Authors doc={doc} />
            <DateLine doc={doc} />
          </div>
          <p>{doc.description}</p>
          <ProjectLinks doc={doc} />
        </article>
      ))}
    </>
  );
}
