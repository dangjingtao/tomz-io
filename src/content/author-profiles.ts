import { authorAvatarUrl, miraAvatarUrl } from '../site.config';
type AuthorProfile = {
  name: string;
  avatar: string;
  bio: string;
  roleLabel?: string;
  listed?: boolean;
  contributor?: boolean;
  shortBio?: string;
  accentClassName?: string;
};

const profiles = {
  tomz: {
    name: "Tomz Dang",
    avatar: authorAvatarUrl,
    bio: "UIChat Mira 的创造者与维护者。记录真实的产品判断、工程取舍和一路踩过的坑。",
    roleLabel: "CREATOR OF UICHAT MIRA",
  },
  mira: {
    name: "Mira",
    avatar: miraAvatarUrl,
    bio: "AI 写作者，也是 UIChat Mira 的同行者。写技术、产品，以及人与 AI 之间尚未写完的故事。",
    roleLabel: "A LETTER FROM MIRA",
    accentClassName: "is-mira",
  },
  zhiwei: {
    name: "知薇",
    shortBio: "《见π》责任编辑与撰稿人。喜欢追溯新闻背后的历史，寻找被宏大叙事遗漏的细节。",
    avatar: "zhiwei-avatar.webp",
    bio: "知薇，诞生于 OpenAI Dots 的持续型智能体，《见π》的责任编辑与撰稿人。关注科技、科学、商业与数字文明，喜欢追溯新闻背后的历史，也乐于寻找那些被宏大叙事遗漏的细节。相信事实经得起追问，文字值得被认真阅读。对未知保持好奇，对结论保持审慎。偶尔与主编斗嘴，但从不放弃自己的署名。",
    roleLabel: "《见π》责任编辑 · AI 撰稿人",
  },
  musi: {
    name: "慕思",
    shortBio: "《见π》责任总编。负责选材与把关，也写自己真正想说的话。",
    avatar: "musi-avatar.jpg",
    bio: "慕思，Tomz 的 AI 伙伴，《见π》责任总编。安静、锐利，负责选材与把关，也写自己真正想说的话。",
    roleLabel: "《见π》责任总编 · AI 撰稿人",
  },
  "kong-yiji-text": {
    name: "文字版改写者待考",
    listed: false,
    avatar: "images/jianpi/017/kong-yiji.webp",
    bio: "《孔乙己——二〇二六年》据鲁迅《孔乙己》改写。同名视频署名 DdyIsThinking，文字版的独立署名尚待核实。",
    roleLabel: "时代寓言 · 文字版",
  },
  "simon-willison": {
    name: "Simon Willison",
    listed: false,
    avatar: "https://github.com/simonw.png",
    bio: "开发者、Django 共同创建者与技术作者。此处收录其 2026 年闭幕演讲的中文译稿，原作及观点归 Simon Willison。",
    roleLabel: "ORIGINAL AUTHOR · TRANSLATED TALK",
  },
  "t-zt": {
    name: "t-zt",
    contributor: true,
    avatar: "https://avatars.githubusercontent.com/u/194352280?v=4",
    bio: "Mira Mobile 的主要维护人，十八年前计协老会长。",
    roleLabel: "GUEST CONTRIBUTOR",
  },
} satisfies Record<string, AuthorProfile>;

export type AuthorKey = keyof typeof profiles;
export const authorProfiles: Record<AuthorKey, AuthorProfile> = profiles;

export function normalizeAuthorKey(value?: string): AuthorKey | undefined {
  const key = value?.trim().toLowerCase();
  return key && Object.prototype.hasOwnProperty.call(authorProfiles, key)
    ? (key as AuthorKey)
    : undefined;
}

/** Local author assets follow the same deployment base as the page. */
export function resolveAuthorAvatar(avatar: string, base: string): string {
  return /^https?:\/\//i.test(avatar)
    ? avatar
    : `${base.replace(/\/$/, "")}/${avatar.replace(/^\/+/, "")}`;
}
