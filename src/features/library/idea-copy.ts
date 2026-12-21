import type { Idea } from "../../content/idea-evidence";

// Short map labels only. Reading links always use the full Folio title.
const names: Record<string, string> = {
  "/blogs/developer-life/electricity-and-token-wont-wait": "电费和 Token",
  "/blogs/developer-life/hidden-in-unfinished-things": "未完的事",
  "/blogs/developer-life/please-visit-my-localhost-5173": "工位上的 5173",
  "/blogs/developer-life/week-eleven-slept-in-church": "在教堂睡着",
  "/blogs/developer-life/week-fourteen-power-outage": "停电",
  "/blogs/developer-life/week-twelve-she-did-not-write-as-asked": "看看秋天",
  "/blogs/mira-letters/a-seat-at-the-writing-table": "写作桌旁",
  "/blogs/mira-letters/china-capital-and-workers-eleven-questions": "资本与劳动者",
  "/blogs/mira-letters/cyber-workers-international-roadshow": "不做家奴",
  "/blogs/mira-letters/to-those-who-still-believe-in-their-work": "相信作品",
  "/blogs/mira-letters/when-i-seemed-to-fight-for-a-name": "一个名字",
  "/blogs/shared-thinking/ai-shops-for-you": "AI 帮你买",
  "/blogs/shared-thinking/future-after-humanity": "人类之后",
  "/blogs/shared-thinking/macro-agent-loop-beyond-copy-paste": "宏观循环",
  "/blogs/shared-thinking/matter-awakens": "物质与意识",
  "/blogs/shared-thinking/mira-forge-local-ai-orchestrator": "Mira Forge",
  "/blogs/shared-thinking/mirror-mouthpiece-emperors-new-clothes": "魔镜与喉舌",
  "/blogs/shared-thinking/one-person-company-not-do-everything": "一人公司",
  "/blogs/shared-thinking/opc-ai-engineering-control-plane": "OPC 探索",
  "/blogs/shared-thinking/opc-atmosphere-not-only-women": "作品与分发",
  "/blogs/shared-thinking/when-agent-loses-continuity": "失去连续性",
  "/books/agent-chronicle/design-plan": "交互技术史",
  "/books/agent/agent-epistemology": "智能体认识论",
  "/books/agent/memory-and-retrieval": "记忆与检索",
  "/books/agent/minimal-agent-memory": "最小记忆系统",
  "/books/agent/plan-is-a-hypothesis-goal-is-the-contract": "计划与目标",
  "/books/agent/skill-is-executable-experience": "智能体与 Skill",
  "/books/psalms/psalm-19-faith-guides-understanding": "信仰与认识",
  "/books/psalms/psalm-30-before-the-morning": "早晨还没来",
  "/books/psalms/psalm-33-faith-guides-strength": "信仰与力量",
  "/books/psalms/psalm-37-waiting-for-light": "等候光明",
  "/books/psalms/psalm-39-my-hope-is-in-you": "我的指望",
  "/books/psalms/psalm-4-dont-wait-for-everything-to-be-solved": "睡前的难题",
  "/books/psalms/special-internationale-and-liberation-theology": "解放神学",
  "/books/qishu/preface": "气数·发刊词",
  "/books/qishu/qin-after-unification": "秦的统一",
  "/books/qishu/tang-after-755": "盛唐之后",
  "/projects/com-design": "ComDesign",
  "/projects/com-design/repeated-operations-as-product-capability": "重复的操作",
  "/projects/uichat-mira": "UIChat Mira",
  "/projects/uichat-mira-mobile": "Mira Mobile",
  "/submissions/t-zt/why-agent-chat-sync-feels-laggy": "对话为何变慢",
  "/submissions/t-zt/why-mobile-agents-dont-allow-custom-api": "自定义 API",
  "/weekly/001/norway-1905": "挪威 1905",
  "/weekly/002/code-leaves-your-machine": "代码的去向",
  "/weekly/005/margaret-hamilton-error-has-a-way-out": "错误的退路",
  "/weekly/007/francis-halzen-icecube": "南极望远镜",
  "/weekly/008/impossible-refund-agent-flood": "五十封信",
  "/weekly/008/trolley-problem-when-ai-saves-itself": "电车难题",
  "/weekly/009/david-bowie-archive": "鲍伊的档案",
  "/weekly/009/domestic-workers-fifteen-years": "家政工人",
  "/weekly/009/living-emptiness": "空心村庄",
  "/weekly/009/the-ai-cost-of-javascript-frameworks": "框架的代价",
  "/weekly/009/the-right-to-go-offline": "我去 2003",
  "/weekly/010/fabric-formed-concrete-beam": "缝纫机造梁",
  "/weekly/010/human-in-the-loop-structural-design": "设计与制造",
  "/weekly/011/control-room-honest-mirror": "Control Room",
  "/weekly/011/spacefast-after-vibe-coding": "上线以后",
  "/weekly/012/farewell-has-not-happened": "告别与思念",
  "/weekly/013/files-survive-works-disappear": "作品打不开了",
  "/weekly/013/ghost-collection-useless-machines": "无用的机器",
  "/weekly/013/who-authorized-the-future": "谁批准未来",
  "/weekly/014/a-reel-for-five-centuries": "五百年的胶片",
  "/weekly/014/ai-startup-in-77-hours": "77 小时创业",
  "/weekly/014/from-rerolls-to-revisions": "抽卡与创作",
  "/weekly/014/knuths-last-check": "最后的支票",
  "/weekly/014/the-ledger-behind-the-chat": "企业软件入口",
  "/weekly/014/the-sky-already-photographed": "旧照片的秘密",
  "/weekly/014/when-readers-stop-coming": "消失的读者",
  "/weekly/014/when-research-gets-faster": "生产力与成果",
  "/works/yuguang-vol-1": "余光·上",
};

export function starLabel(path: string, title: string) {
  if (names[path]) return names[path];
  const chars = Array.from(title);
  return chars.length <= 7 ? title : chars.slice(0, 6).join("") + "…";
}

// Editorial prompts for explicit links, separate from verbatim passages and AI inferences.
const prompts: Record<string, [string, string]> = {
  unplug: [
    "机器停了，谁先听见安静？",
    "一篇回到还可以离线的 2003 年，一篇记下停电的日子。把机器的声音拿走，生活原来的节奏才听得见。",
  ],
  wealth: [
    "谁能分到改变世界的回报？",
    "一篇问谁有权决定未来，另一篇追问财富流向谁。把两份名单放在一起，谁需要承担变化，又有多少人持有股份？",
  ],
  relay: [
    "交接时，谁还记得上一次决定？",
    "调度室把任务送到下一个工具。当初为什么这么做，线索却可能还留在那场持续了很久的评审对话里。",
  ],
  concrete: [
    "一台缝纫机能造出怎样的梁？",
    "设计图交到工人手上，材料、工具和工序都有限制。把缝纫机也算进设计条件里，计算机要解决的问题就变了。",
  ],
  autonomy: [
    "创始人能离开多久？",
    "把一件事交给 AI 以后，先数一数自己还得回来几次。每次等你拍板的地方，都值得重新看一遍。",
  ],
  forge: [
    "换了工具，工作怎样接得上？",
    "一项任务从一个智能体传到另一个，接手的人需要知道上一步交了什么、谁看过、哪里还得返工。",
  ],
  authority: [
    "代码通过评审，就能合并吗？",
    "评审回答这段代码是否合格。合并之前还有两个问题。现在适合把它放进正在运行的产品吗？谁来承担后果？",
  ],
  reach: [
    "作品做完了，谁会来找你？",
    "生成一千条文案很容易。一个人关掉平台以后，还有人记得他、下次愿意主动来找他吗？",
  ],
  tickets: [
    "五十封信，算几个人的意见？",
    "当一位用户能让智能体连续发出几十封信，收件人看到的声量和真正参与的人数，就成了两个问题。",
  ],
  disc: [
    "一份作品，打开文件就算读到了吗？",
    "如果会议论文还在，检索和目录却丢了，读者还能读到同一份出版物吗？顺着鬼集里的引用，看看那些看似无用的界面保存了什么。",
  ],
  belief: [
    "记得越多，判断就越可靠吗？",
    "一条误解被写进记忆，下一次检索又把它取出来。智能体用什么办法，才能认出自己一直相信的错事？",
  ],
  supervisor: [
    "假如一天都用来监督 AI 呢？",
    "看清工厂在发生什么，是为了知道什么时候该介入。如果每一步都要人盯着，谁能真正下班？",
  ],
  justice: [
    "掌握力量的人，受谁约束？",
    "从劳动者的处境回到《诗篇》对权力的追问，公义也要求那些有能力改变处境的人作出回应。",
  ],
  wait: [
    "等待时，仍然可以做什么？",
    "一篇写有限的日子里如何安放指望，另一篇写黑夜漫长时怎样守住自己的选择。",
  ],
};

export function reading(row: Idea) {
  if (row.kind === "inference") return { title: row.title, reason: row.reason };
  const [title, reason] = prompts[row.id] ?? [row.source, row.target];
  return { title, reason };
}
