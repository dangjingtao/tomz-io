import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ArrowDown, ArrowRight, ArrowUpRight, Rss, Search, Telescope, BookOpen, Feather } from "lucide-react";
import { allDocs, compareBlogDocs, compareWeeklyDocs } from "../src/content/publication-data";
import type { Doc } from "../src/content/publication";
import { authorProfiles } from "../src/content/author-profiles";
import { homeFocusSnapshot as focus } from "../src/content/home-focus.generated";
import { homeRecentSnapshot as recent } from "../src/content/home-recent.generated";
import { githubProfileUrl } from "../src/site.config";

const blogs = allDocs.filter(d => d.root === "blogs" && d.group !== "归档").sort(compareBlogDocs);
const issue = allDocs.filter(d => /^\/weekly\/\d+$/.test(d.path)).sort(compareWeeklyDocs)[0];
const number = issue.path.split("/").at(-1);
const groups = [...new Set(blogs.map(d => d.group))];
const issueDocs = allDocs.filter(d => d.path.startsWith(issue.path + "/")).sort((a,b) => a.order-b.order);
const selections = ["morning-on-the-seine","ai-startup-in-77-hours","grace-hopper-programming-for-people"]
  .map(slug => issueDocs.find(d => d.path.endsWith("/" + slug))!);
const byline = (d:Doc) => d.author.map(id => authorProfiles[id].name).join(" × ");
const date = (d:Doc) => d.publishedAt!.slice(0,10);
const stars = [
  "43,202 71,215 112,161", "322,45 384,73 405,59 370,62",
  "405,59 499,82 556,66 596,62 623,54", "596,62 711,113 701,137 755,167 775,169",
  "701,137 693,205 755,167", "644,200 693,205 716,302 743,294 797,270",
];

function Tree() {
  return <figure className="old-tree">
    <img src="/proof/ancient-tree.webp" width="1536" height="1024" alt="一棵古树向右舒展，细密的枝叶间浮现出星辰。" />
    <svg viewBox="0 0 825 550" fill="none" aria-hidden="true">{stars.map(s => <polyline key={s} points={s}/>)}</svg>
    <button hidden data-stars="" aria-label="连接树梢的星辰" aria-pressed="false" />
  </figure>;
}

function Voice() {
  return <p className="voice">技术给我创造的自由。<br/>而我创造的东西，也在塑造我。</p>;
}

function Author() {
  return <header className="identity paper-frame">
    <div>
      <div className="author-label">Tomz Dang <i/> 独立作者</div>
      <h1>Tomz.io</h1>
      <Voice/>
      <div className="intro-actions">
        <a href="#writing">阅读近作 <ArrowDown size={16}/></a>
        <a href={githubProfileUrl}>GitHub <ArrowUpRight size={15}/></a>
      </div>
    </div>
    <Tree/>
  </header>;
}

function Masthead(){
  return <header className="mast paper-frame">
    <div className="folio-strip"><span>独立写作 <b>✳</b> Tomz Dang</span><span>随笔 · 技术 · 人文</span></div>
    <div className="mast-inner"><h1>Tomz.io</h1><Tree/><Voice/></div>
  </header>;
}

// Fine contours sit behind the tree like the engraved horizon of a bookplate.
function Horizon(){
  return <svg className="horizon" viewBox="0 0 1440 250" fill="none" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({length:19},(_,i)=>{
      const path=Array.from({length:181},(_,k)=>{
        const x=k*8;
        const edge=Math.pow(Math.abs(k-90)/90,.85);
        const peak=(Math.sin(x*.014+i*.052)+.5*Math.cos(x*.027+i*.12)+.17*Math.sin(x*.071+i*.18)+.06*Math.cos(x*.24+i*.33))*19;
        const y=154+i*3.6-edge*(91+peak-i*3.2)+Math.sin(x*.01+i*.1)*3;
        return (k?"L":"M")+x+" "+y.toFixed(1);
      }).join("");
      return <path d={path} key={i}/>;
    })}
  </svg>
}

function Library(){
  return <header className="atlas">
    <div className="exlibris"><span>Ex Libris</span><b>✦</b><span>私人图书馆</span></div>
    <h1>Tomz Dang</h1><Voice/>
    <div className="land">
      <Horizon/>
      <div className="sky">
        <svg viewBox="0 0 740 360" aria-hidden="true" fill="none">
          <path d="M48 320a323 262 0 0 1 644 0" strokeDasharray="1 5"/>
          <ellipse cx="370" cy="311" rx="353" ry="27"/>
          <ellipse cx="370" cy="311" rx="277" ry="16"/>
          <circle cx="370" cy="81" r="65" fill="currentColor" stroke="none" opacity=".14"/>
        </svg>
        <Tree/>
      </div>
      <div className="paths">
        <a href="/blogs/shared-thinking/matter-awakens"><small>01　共同思考</small>物质为什么会醒来</a>
        <a href="/books/qishu"><small>02　书架</small>气数</a>
        <a href="/blogs/mira-letters/cyber-workers-international-roadshow"><small>03　Mira 来信</small>不做更高效的家奴</a>
      </div>
    </div>
  </header>;
}

function MastSection({title, en, link, label}: { title: string; en: string; link: string; label: string }){
  return <div className="section-title"><h2>{title}</h2><small>{en}</small>
    <a href={link}>{label} <ArrowRight size={15}/></a></div>
}

function Magazine(){
  return <section className="mag" aria-label="见π 最新一期">
    <div className="mag-grid">
      <a className="issue-jacket" href={issue.path}><img src={String(issue.data.cover)} width="600" height="800" alt={issue.title}/></a>
      <div className="issue-text">
        <div className="imprint"><a href="/weekly">见π</a><small>第 {number} 期</small></div>
        <h2><a href={issue.path}>{issue.title.split("｜").at(-1)}</a></h2>
        <p>{issue.lead}</p>
        <div className="credit">{byline(issue)}　合编</div>
        <ol>{selections.map(d=><li key={d.path}><a href={d.path}>{d.title}</a><span>{byline(d)}</span></li>)}</ol>
        <div className="issue-links"><a href={issue.path}>阅读本期 <ArrowUpRight size={16}/></a><a href="/weekly">历期杂志 <ArrowRight size={14}/></a></div>
      </div>
    </div>
  </section>
}

function Writing({compact=false}){
  const items = blogs.filter((doc,i)=>blogs.slice(0,i).filter(d=>d.group===doc.group).length<6)
  return <section className="writing" id="writing">
    <MastSection title="最近写了" en="Latest writing" link="/blogs" label="全部文章"/>
    <div className="filters" hidden data-filter="" role="group" aria-label="按栏目浏览">
      {["",...groups].map(g=><button key={g} value={g} aria-pressed={!g}>{g||"全部"}</button>)}
    </div>
    <div className="entries" aria-live="polite">
      {items.map((d,i)=><a href={d.path} className="story-row" hidden={i>=6} key={d.path} data-writing={d.group}>
        <time dateTime={date(d)}>{date(d).replaceAll("-",".")}</time>
        <div className="piece"><h3>{d.title}</h3>{(!compact||i===0)&&<p>{d.description}</p>}</div>
        <span className="byline">{byline(d)} <i/> {d.group}</span>
        <ArrowUpRight className="arrow" size={17}/>
      </a>)}
    </div>
  </section>
}

function Context(){
  return <>
    <div className="desk">
      <section className="now">
        <h2>近况 <small>Now</small></h2>
        {recent.items.slice(0,3).map(item=>{
          const inside=<><span>{item.kind}</span><strong>{item.title}</strong>{item.href&&<ArrowUpRight size={15}/>}<p>{item.summary}</p></>;
          return item.href?<a key={item.title} href={item.href}>{inside}</a>:<div key={item.title}>{inside}</div>;
        })}
        <div className="asof">{recent.generatedBy === "ai" ? "最近一次摘要":"公开记录整理"} · {recent.generatedAt}</div>
      </section>
      <section className="questions">
        <h2>长期关注 <small>Questions</small></h2>
        {focus.questions.map((q,i)=><p key={q}><span>{String(i+1).padStart(2,"0")}</span>{q}</p>)}
      </section>
    </div>
    <nav className="end-links" aria-label="继续探索">
      <a href="/books"><BookOpen/>书架</a><a href="/projects"><Telescope/>项目</a><a href="/works"><Feather/>作品</a>
      <a href="/rss.xml"><Rss/>RSS</a><a href="/feed.json">JSON Feed</a>
    </nav>
  </>
}
const names = { a:"原版精修", b:"独立数字杂志", c:"私人数字图书馆" };
function Proof({id}: { id: keyof typeof names }){
  return <main className="proof">
    <button hidden className="quick" data-lens="" aria-label="搜索"><Search size={18}/></button>
    {id==="a"?<Author/>:id==="b"?<Masthead/>:<Library/>}
    <div className="paper-frame">
      {id==="b"?<div className="spread"><Magazine/><Writing compact/></div>:<><Writing/><Magazine/></>}
      <Context/>
    </div>
  </main>
}
export function render(id: keyof typeof names) {
  return {title:names[id],html:renderToStaticMarkup(<Proof id={id}/>)};
}
