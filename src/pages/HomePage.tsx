import { useEffect, useRef, useState } from "react";
import Shuffle from "../components/Shuffle";
import TargetCursor from "../components/Target_cursor";

type Mode = "Work" | "Lab" | "Notes" | "Contact";
type ProjectCard = { title: string; text?: string; problem?: string; solution?: string; check?: string };
type Section = {
  label: string; text?: string; cards?: ProjectCard[]; flow?: string[];
  rows?: Array<{ method: string; goal: string; presentation: string }>;
  process?: Array<{ title: string; detail: string }>;
  mappings?: Array<{ title: string; input: string; output: string }>;
  knowledgeLinks?: Array<{ id: string; title: string }>;
};
export type Project = {
  id: string; title: string; short: string; category: "Work" | "Lab"; source: "company" | "personal"; period: string; status: string;
  tags: string[]; role: string; result: string; resultPoints?: string[]; sections: Section[]; cover?: string;
  gallery?: Array<{ src: string; alt: string; label?: string }>; url?: string; visitLabel?: string;
};
const modes: Mode[] = ["Work", "Lab", "Notes", "Contact"];
const labels: Record<Mode, string> = { Work: "工作作品", Lab: "个人实验", Notes: "知识沉淀", Contact: "联系我" };
export const coursewareDirectory = [
  ["overview", "总览"], ["diagram-index", "全部图谱"], ["beginner-guide", "新手入口"],
  ["architecture", "总架构"], ["generation", "生成链路"], ["callbacks", "调用回调"],
  ["sequence", "生成时序"], ["state", "状态机"], ["ai-calls", "AI 调用"], ["scene-types", "Scene 分支"],
  ["routing", "能力路由"], ["research", "联网搜索"], ["assets", "资源生命周期"], ["media", "媒体管线"],
  ["agents", "课堂 Agent"], ["runtime", "播放引擎"], ["interactive-runtime", "互动 HTML"],
  ["recovery", "错误恢复"], ["iteration", "编辑重生成"], ["security", "安全边界"], ["objects", "对象关系"], ["code-index", "代码索引"],
] as const;
const hasMixedCjkLatin = (text: string) => /\p{Script=Han}/u.test(text) && /[A-Za-z]/.test(text);
const isHanCharacter = (text: string) => /\p{Script=Han}/u.test(text);

function renderTitleText(text: string) {
  if (!hasMixedCjkLatin(text)) return text;
  return Array.from(text).map((character, index) => isHanCharacter(character)
    ? <span className="cjk-size-adjust" key={`${character}-${index}`}>{character}</span>
    : character);
}

export const projects: Project[] = [
  {
    id: "muldo", title: "MulDo / 协作与项目管理 Agent", short: "多角色项目管理 × Agent Runtime × Function Calling × 多人协同 Agent",
    category: "Lab", source: "personal", period: "2026", status: "搭建中", role: "个人产品探索 / Agent 协作流程 / 项目管理体验",
    result: "围绕多人、多 Agent 与项目协同持续验证产品形态",
    tags: ["多角色项目管理", "Function Calling", "多人协同 Agent"],
    sections: [
      { label: "项目概览", text: "MulDo 是一个探索多人协作 Agent、在线协同与项目管理如何结合的个人项目。" },
      { label: "探索问题", text: "当 Agent 参与多人项目时，任务、上下文、进度与产出如何在团队成员之间保持可见并持续协同，是 MulDo 正在探索的核心问题。" },
      { label: "产品方向", text: "围绕“多人 × 多 Agent × 项目”组织协作：让团队成员在线协同推进项目，并在同一工作上下文中协调 Agent 任务与项目进度。" },
      { label: "调研与知识沉淀", text: "围绕 MulDo 的产品方向，整理了 AI 协作工具竞品、开源源码实现，以及多人协作 Agent 的赛道机会。", knowledgeLinks: [
        { id: "muldo-competitor-landscape", title: "AI 协作工具与开源实现" },
        { id: "muldo-opportunity-sectors", title: "多人协作 Agent 的赛道机会" },
      ] },
      { label: "当前阶段", text: "项目仍在推进中。当前作品集仅呈现已明确的产品方向；具体功能、交互方案与验证结果将在完成实际设计和开发后补充。" },
    ],
  },
  {
    id: "ai-ppt", title: "觅知网 AI PPT", short: "项目负责人 / AI 产品经理｜把生成能力接入觅知网 PPT 业务",
    category: "Work", source: "company", period: "2024.03–2024.12", status: "线上运行", role: "项目负责人 / AI 产品经理",
    result: "累计实现五百万元营收，并提升内部 PPT 内容生产效率",
    resultPoints: [
      "打通“需求输入 → 内容生成 → 编辑导出 → 付费转化”闭环，累计实现五百万元营收，并提升内部 PPT 内容生产效率。",
    ],
    url: "https://www.51miz.com/ai/ppt", tags: ["AI PPT", "主题 / 文档生成", "在线编辑"],
    gallery: [
      { src: "/assets/portfolio/ai-ppt-company/01-home.png", alt: "觅知网 AI PPT 首页，展示主题生成、文档生成和上传 PPT 自动美化入口", label: "01 / 首页：三种 PPT 创作入口" },
      { src: "/assets/portfolio/ai-ppt-company/02-generation-entry.png", alt: "AI PPT 工作台，支持输入主题、上传文档和上传 PPT 自动美化", label: "02 / 工作台：选择生成方式" },
      { src: "/assets/portfolio/ai-ppt-company/03-outline.png", alt: "AI 根据输入内容生成 PPT 大纲，支持重新生成或继续选择模板", label: "03 / 大纲：先确认内容结构" },
      { src: "/assets/portfolio/ai-ppt-company/04-template-picker.png", alt: "AI PPT 模板选择器，可按风格、颜色筛选演示文稿模板", label: "04 / 模板：按风格与颜色筛选" },
      { src: "/assets/portfolio/ai-ppt-company/05-editor.png", alt: "生成后的 PPT 在线编辑界面，可查看页面并使用 AI 更换模板", label: "05 / 编辑：生成后继续调整" },
      { src: "/assets/portfolio/ai-ppt-company/06-presentation-result.png", alt: "AI 生成的年度工作总结 PPT 及在线编辑工作台", label: "06 / 结果：演示文稿与编辑工作台" },
      { src: "/assets/portfolio/ai-ppt-company/07-layout-change.png", alt: "在线编辑 PPT 时打开的页面版式更换面板", label: "07 / 版式：在编辑中更换页面结构" },
    ],
    sections: [
      { label: "项目背景", cards: [
        { title: "市场｜AI 生成 PPT 进入早期发展阶段", text: "2024 年初市场升温，竞品尚未形成绝对壁垒。传统 PPT 制作要经历找资料、整理内容、挑模板和逐页排版；早期 AI 产品虽开始自动生成大纲并套用模板，结果离可直接交付仍有内容与版式调整工作。" },
        { title: "业务｜觅知网已有用户与版式资源", text: "觅知网长期服务 PPT 用户，积累了模板和设计资源，也有在线编辑能力。这些积累为把 AI 生成接入现有 PPT 制作链路提供了基础。" },
      ] },
      { label: "项目目标", text: "让用户从自己的主题或材料出发，得到内容贴合、版式合适且能继续编辑的 PPT；把觅知网的素材、模板和在线编辑能力接入一条完整的 AI 制作链路。", flow: ["用户主题 / 材料", "生成内容与大纲", "匹配模板与版式", "在线编辑与导出"] },
      { label: "本人职责", cards: [
        { title: "产品方案与项目推进", text: "作为项目负责人和 AI 产品经理，负责从需求梳理、核心流程设计到跨团队推进，覆盖输入、生成、编辑、导出与付费链路。" },
        { title: "生成策略与模板能力", text: "围绕内容质量和页面表现设计模型、Prompt、RAG 与生成格式策略；推动模板数字化、主题和内容结构匹配，以及生成后的版式调整能力。" },
        { title: "体验迭代与业务验证", text: "结合用户生成、编辑和导出等使用环节完善产品方案，并与算法、设计和研发协作落地，通过数据分析与 A/B 测试迭代转化路径。" },
      ] },
      { label: "用户痛点与觅知网的解法", text: "用户不仅要“生成一份 PPT”，还要让资料找得到、内容放得下、页面看起来合适。觅知网的素材和模板积累，加上在线编辑能力，可以分别处理内容来源与版式适配。", cards: [
        { title: "资料难找｜补足内容与素材来源", text: "用 AI 帮助查找和组织素材；支持上传文档或已有 PPT，让生成过程能参考用户自己的材料，减少主题输入过少、背景不明带来的内容偏差。" },
        { title: "模板不合适｜按主题和内容结构匹配", text: "对 PPT 模板做数字化清洗和打标。生成时结合用户主题、章节结构和每页分点数量，从库内匹配相应风格与内容容量的页面，而不只按标题套一套固定模板。" },
        { title: "页面不满意｜保留调整空间", text: "为相近内容量准备不同版式，用户可在生成后替换页面布局；整体配色也可单独调整。这样内容不必为了迁就某一张模板而被迫删改。" },
      ] },
      { label: "关键难点与解决方案", cards: [
        { title: "主题太宽泛｜补上行业语境", problem: "只给一个宽泛主题时，AI 容易生成通用、空洞的内容，缺少具体行业中的结构和表达方式。", solution: "利用觅知网积累的 PPT 与行业 Know-how 建立轻量 RAG；先对主题做 query 改写和路由拆解，命中相关主题资料后，再把检索到的内容用于大纲与页面生成。", check: "检查改写后的主题是否保留用户意图、检索内容是否相关，以及生成结果是否体现行业语境。" },
        { title: "页面容易长得一样｜控制内容与版式变化", problem: "相似的生成格式容易让不同章节都套用相同结构；每页分点数量也可能与所选版式容量不匹配。", solution: "一方面通过 Prompt 和生成格式约束页面结构；另一方面用代码按行业和版式调整章节分点数量的随机范围，控制页面内容颗粒度，避免所有页面生成成同一种段落结构。", check: "对照不同章节和版式，检查内容量是否适配页面、章节之间是否有足够的结构变化。" },
        { title: "生成质量｜多模型与多维评估", text: "按任务选取多个模型，结合模型选型、Prompt 策略、RAG 文档解析和 Workflow 设计持续调优；评估覆盖内容准确性、逻辑结构与页面布局，不以“生成成功”代替质量验收。" },
      ] },
      { label: "生成入口｜从用户已有材料开始", cards: [
        { title: "输入主题", text: "从一个主题开始，生成内容结构并继续制作 PPT。" },
        { title: "上传文档", text: "以用户现有文档为内容依据，减少重新整理资料的步骤。" },
        { title: "上传 PPT 美化", text: "从已有演示稿开始，进入自动美化和后续编辑流程。" },
        { title: "选模板并上传材料", text: "用户先选定 PPT 模板，再上传材料套用，保留对整体风格的主动选择。" },
      ] },
      { label: "商业化", text: "结合用户生成、编辑和导出行为，设计会员权益、生成额度与付费路径；再用数据分析和 A/B 测试优化转化策略。" },
      { label: "项目沉淀", text: "沉淀 PPT 内容组织、结构规划、版式设计和编辑交付等行业 Know-how，并将传统专业制作方法转化为可复用的生成流程、规则与质量标准。" },
    ],
  },
  {
    id: "ai-design", title: "觅知网 AI 素材生成中台与前台", short: "从 AI 素材创作分发中台，到 Web、APP 与编辑器端产品",
    category: "Work", source: "company", period: "2025", status: "线上运行", role: "产品经理 / 项目负责人",
    result: "中台累计节约百万级成本；前台产品累计实现近百万级营收",
    resultPoints: [
      "提升素材生产与分发效率：除复杂设计场景外，其余场景生产效率提高 10 倍以上；降低外部设计师与审核师的招募、投稿成本，以及平台存储和带宽成本，累计节约百万级成本。",
      "将中台能力产品化至网站、APP 与编辑器端，前台累计实现近百万级营收。",
    ],
    url: "https://www.51miz.com/ai/image", tags: ["AI 素材创作分发中台", "AI 生图应用", "Web"],
    gallery: [
      { src: "/assets/portfolio/ai-design/07-review.png", alt: "AI 素材审核工作台：批量筛选、查看生成信息并处理素材入库", label: "01 / 后台审核工作台：批量快筛与素材入库" },
      { src: "/assets/portfolio/ai-design/01-home.jpg", alt: "觅知网 AI 生图首页与素材创作入口", label: "02 / 前台首页：AI 生图入口与创作引导" },
      { src: "/assets/portfolio/ai-design/02-tools.jpg", alt: "AI 图片处理工具入口与功能卡片", label: "03 / AI 图片处理：智能抠图、消除、变清晰与扩图" },
      { src: "/assets/portfolio/ai-design/03-handcopy.jpg", alt: "AI 手抄报生图与自然语言编辑界面", label: "04 / AI 生图：生成结果与自然语言修改" },
      { src: "/assets/portfolio/ai-design/04-poster.jpg", alt: "AI 海报设计与提示词编辑界面", label: "05 / AI 海报：主题生图与快速修改" },
      { src: "/assets/portfolio/ai-design/05-editor.jpg", alt: "在线设计编辑器中的 AI 生成海报", label: "06 / 在线编辑：生成素材的二次设计" },
      { src: "/assets/portfolio/ai-design/06-generation.jpg", alt: "AI 生成结果页面与重新编辑、再次生成操作", label: "07 / 生成结果：编辑、再生成与连续创作" },
    ],
    sections: [
      { label: "项目背景 / 两端问题", cards: [
        { title: "后台｜供给规模与成本", text: "素材需求定制化、长尾且高频。过去依赖外部设计师逐单制作，再人工审核、打标并跨多个平台分发；供给成本、重复存储和审核效率逐渐成为规模化瓶颈。" },
        { title: "前台｜找图、用图与编辑闭环", text: "把后台生图能力产品化，并结合公司已有的在线编辑、AI 抠图和超清能力，形成设计师找图、用图、加工的一体化前台路径。" },
      ] },
      { label: "关键决策 / 先搭中台，再做前台产品化", text: "从内部高频、重复的素材需求切入：先把创作、审核、素材治理与分发组织成可复用链路，再将成熟能力开放给前台产品。", flow: ["AI 素材创作分发中台", "Web", "APP", "编辑器端"] },
      { label: "关键难点与解决方案", cards: [
        { title: "需求解析｜先弄清用户想要什么", text: "将需求拆成主题、用途、风格与画面要素。描述含糊时先改写 query；需要时联网补充最新知识，再进入生成，减少因需求缺项导致的反复试错。" },
        { title: "模型路由｜按任务选擅长的模型", text: "不同任务走不同模型：例如 Nano Banana 更适合手抄报，即梦 4.0 更适合艺术字。系统按需求特征匹配模型与生成方式，不用同一模型硬套所有场景。" },
        { title: "多轮生成｜每次结果都能追溯", text: "把需求解析、模型选择、批量生图和结果检查编排成连续流程；Agent 可判断结果是否需要重试。每次生成保留全链路细节，便于定位问题、调整后续生成。" },
        { title: "简化人工审核｜AI 补齐素材信息", text: "SEO 标题、关键词和检索标签均由 AI 生成。审核工作台把素材集中呈现，支持每页约 50 张批量快筛；通过后进入中台素材池，减少逐张查看与手工补录。" },
        { title: "素材复用｜加工入库并多端分发", text: "审核通过后自动超清放大、入库并供下游平台调用；同时把生成和编辑能力延伸到网站、APP 与编辑器端。" },
      ] },
      { label: "前台产品化与反馈闭环", text: "按海报、手抄报等细分类目拆分创作入口，把在线编辑、抠图和超清等已有能力接入对应场景。用户的使用与编辑反馈回到后台，用于调整需求理解、模型路由和素材生产。", flow: ["后台：生成、审核、入库", "前台：按类目创作与编辑", "反馈：问题与使用信号回流"] },
    ],
  },
  {
    id: "ai-speed", title: "AI Speed", short: "面向海外与国内用户的 AI 视频创作功能",
    category: "Work", source: "company", period: "2026", status: "工作项目", role: "AI 视频创作功能产品负责人（短剧带货、AI 萌宠跳舞）",
    result: "负责 AI 带货与短剧带货、AI 萌宠跳舞功能的产品规划与生成链路设计", url: "https://apps.apple.com/us/app/ai-speed-%E5%8A%A0%E9%80%9F%E5%88%9B%E4%BD%9C-%E7%88%86%E5%8F%91%E7%81%B5%E6%84%9F/id6744090915",
    tags: ["AI带货视频", "说唱带货视频", "出海"],
    gallery: [
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/73/16/1a/73161af1-a194-9acf-52ce-0195a726f98a/_U9996_U9875.png/1242x2688bb.jpg", alt: "AI Speed 应用商店产品介绍截图", label: "01 / AI Speed 产品入口" },
      { src: "/assets/portfolio/ai-speed/03-commerce-entry.jpg", alt: "AI Speed 带货类型选择页，包含短剧带货等创作入口", label: "02 / 带货类型选择" },
      { src: "/assets/portfolio/ai-speed/04-short-drama-steps.jpg", alt: "短剧带货流程：上传商品、生成提示词并生成带货视频", label: "03 / 短剧带货生成步骤" },
      { src: "/assets/portfolio/ai-speed/05-product-and-prompt.jpg", alt: "短剧带货创作页，展示商品素材、热门案例和视频提示词", label: "04 / 商品素材与剧情提示词" },
      { src: "/assets/portfolio/ai-speed/06-generation-result.jpg", alt: "AI 短剧带货视频生成中页面", label: "05 / AI 视频生成中" },
      { src: "/assets/portfolio/ai-speed/07-commerce-video.jpg", alt: "AI 短剧带货成片，展示超市场景中的剧情演绎", label: "06 / 短剧带货成片" },
    ],
    sections: [
      { label: "项目概览", text: "AI Speed 是面向海外与国内用户的 AI 视频创作产品，包含 AI 带货与短剧带货、AI 萌宠跳舞等创作方向。本人负责这两类功能的产品规划、创作流程设计，并协同设计、算法与研发推进落地。" },
      { label: "负责方向｜为什么聚焦这两类创作", text: "短视频信息流里的硬广很容易被用户划走，直接推销也容易引起反感；另一方面，剧情丰富、节奏鲜明的短剧有明确的观看吸引力。因此，短剧带货尝试先用剧情留住观众，再让商品自然进入情节、承接卖点。萌宠跳舞则把用户熟悉的角色形象变成轻松、有记忆点的动态内容，拓展更偏娱乐和分享的创作体验。", cards: [
        { title: "AI 带货与短剧带货", text: "负责商品带货创作体验，重点规划 AI 真人短剧带货：用开场 Hook、人物关系、冲突和反转吸引观看，让商品成为推动剧情的道具并自然呈现卖点。" },
        { title: "AI 萌宠跳舞", text: "负责 AI 萌宠与跳舞功能的产品体验设计，围绕角色图片和舞蹈视频的组合，组织从创意输入到动态成片的用户路径。" },
      ] },
      { label: "短剧带货｜用剧情完成 Hook 与商品表达", text: "短视频需要在开场快速抓住注意力（Hook）。短剧带货不只是把商品放进画面，而是先用剧情吸引观众，再让商品成为推动情节、解决矛盾或触发反转的关键道具。带货表达可采用 AI 真人短剧、AI 漫剧、品牌/剧情植入等形式；本项目重点是 AI 真人短剧。", process: [
        { title: "输入商品资料", detail: "上传商品图片，补充商品信息与核心卖点，作为脚本创作和后续画面生成的依据。" },
        { title: "生成短剧脚本与 Hook", detail: "由 LLM 根据商品资料生成短剧脚本，明确开场吸引点、人物关系、剧情冲突和反转，并把商品卖点融入剧情，让商品参与推动故事，而不是生硬插播。" },
        { title: "设计角色、场景与分镜", detail: "根据脚本生成角色、场景和分镜图；统一人物形象、服装与场景设定，为多个镜头提供一致的视觉参照。" },
        { title: "拆分并生成短视频镜头", detail: "把剧情拆成多个镜头分别生成，覆盖人物表演、对话、动作和商品展示；在关键情节中安排商品特写，保证故事推进与卖点呈现都有画面承接。" },
        { title: "完成声音与画面后期", detail: "对镜头进行配音、口型、字幕和配乐处理，再按剧情节奏剪辑组合，输出完整的短剧带货视频。" },
      ] },
      { label: "AI 萌宠跳舞｜角色图片 + 舞蹈视频", text: "用户提供一张角色图片和一段舞蹈视频，由自研动作迁移模型把驱动视频中的动作迁移到新角色上，生成角色跳同一段舞的视频。这里的核心是让动作跟得上，同时尽量保留输入角色的外观与辨识度。", process: [
        { title: "输入角色与动作素材", detail: "上传角色图片，并选择或提供一段舞蹈视频，分别作为角色外观参考和动作驱动素材。" },
        { title: "筛选适合迁移的舞蹈视频", detail: "优先使用单人连续镜头，避免动作过快、频繁切镜；这样驱动动作更容易连续提取，也能减少镜头变化造成的动作断点。" },
        { title: "提取舞蹈动作序列", detail: "从驱动视频中提取随时间变化的动作/姿态信息，将动作与角色外观作为不同条件处理，为后续迁移提供连续的动作信号。" },
        { title: "自研模型迁移动作并生成视频", detail: "自研动作迁移模型将舞蹈动作映射到输入角色，生成新角色跟跳的视频；重点兼顾动作跟随、角色外观保持和前后帧的时序连贯。" },
      ] },
    ],
  },
  {
    id: "avora", title: "声映 Avora", short: "从 AI 写歌到个性化音乐 MV，设计完整创作与视频生成链路",
    category: "Work", source: "company", period: "2026", status: "工作项目", role: "产品负责人 / App 0 到 1（PRD、AI 辅助 UI、创作素材供给与音乐 MV 生成工作流）",
    result: "完成 AI 写歌与个性化音乐 MV 创作链路；与算法协同将视频生成 RTF 从 42 降至约 8", url: "https://apps.apple.com/cn/app/%E5%A3%B0%E6%98%A0-ai%E5%86%99%E6%AD%8C-ai%E9%9F%B3%E4%B9%90mv%E5%88%9B%E4%BD%9C-ai%E4%BD%9C%E6%9B%B2-%E5%8E%9F%E5%88%9B%E7%BC%96%E6%9B%B2%E4%BC%B4%E5%A5%8F/id6780820901",
    tags: ["AI写歌", "AI音乐MV"],
    gallery: [
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/d7/7f/84/d77f84aa-349e-bbb3-0c2b-f9a75c5f8bf4/1242_2688_U2014_U201401.png/1242x2688bb.jpg", alt: "声映 Avora 应用商店产品介绍截图", label: "01 / 声映 Avora 产品入口" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/82/aa/91/82aa9119-be32-7407-731c-86d5969c8c60/1242_2688_U2014_U201402.png/1242x2688bb.jpg", alt: "声映 Avora AI 音乐创作截图", label: "02 / AI 音乐创作" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/3f/ec/8a/3fec8a50-d176-8d9a-f217-547879f8a6cf/1242_2688_U2014_U201403.png/1242x2688bb.jpg", alt: "声映 Avora AI 写歌功能截图", label: "03 / AI 写歌" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/32/a2/87/32a28738-a0fe-7ba1-15b3-f1f672a07c36/1242_2688_U2014_U201404.png/1242x2688bb.jpg", alt: "声映 Avora 音乐 MV 生成功能截图", label: "04 / AI 音乐 MV" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/13/a8/59/13a85963-2125-35d9-3442-9a94680be77b/1242_2688_U2014_U201405.png/1242x2688bb.jpg", alt: "声映 Avora 创作结果截图", label: "05 / 创作与结果预览" },
    ],
    sections: [
      { label: "项目背景｜让用户做出值得分享的作品", cards: [
        { title: "市场机会｜AI 音视频进入大众创作", text: "AI 写歌和视频生成降低了音乐创作门槛。项目希望把两种能力放进同一款 App，让用户从一句想法或几句话开始，完成一首歌和一支自己的音乐 MV。" },
        { title: "产品与商业思路｜先让用户有作品", text: "产品采用 IAP 付费模式，并面向海外市场探索 IAA。商业思路不是先推付费点，而是先让用户快速得到有个人特色、可以分享的作品；用户能把歌曲或 MV 发到社交媒体、经营自己的达人账号或分享给私域，获得表达、认可或实际收益的机会，再建立持续使用和付费意愿。" },
      ] },
      { label: "产品模块与本人职责", cards: [
        { title: "AI 写歌与音乐创作", text: "负责从零到一规划 App 与核心创作流程，包括产品 PRD、功能结构和体验方案，让用户可以从主题、歌词或简短描述开始创作歌曲。" },
        { title: "AI 音乐 MV", text: "负责将用户形象、歌曲和动作模板组织成完整的个性化 MV 生成体验，并与算法一起搭建、优化视频生成工作流。" },
        { title: "AI 完成设计与素材供给", text: "项目没有专职 UI。由我借助 AI 完成 Logo、App 界面设计稿、视觉规范和设计验收；前期 AI 形象、音色、歌曲及视频 MV 模板也由我负责准备与供给。" },
      ] },
      { label: "个性化 MV｜从用户照片到动作分镜", text: "模板先被拆成可复用的分镜单元：每个单元包含动作骨骼、场景提示词和服饰提示词。用户上传照片后，系统结合用户形象与场景、服饰要求生成多角度肖像，再绑定动作骨骼，逐镜生成演出视频。", process: [
        { title: "准备分镜模板", detail: "把预制视频模板拆成镜头单元，标注动作骨骼与动作节奏，并分别整理场景和服饰提示词。" },
        { title: "生成用户多角度形象", detail: "以用户上传照片为身份依据，结合目标场景和服饰提示词，生成正面、侧面等多角度肖像，为后续动作生成提供一致的角色素材。" },
        { title: "检查形象一致性", detail: "审核 Agent 检查多角度肖像中的身份、服饰和画面一致性；发现服装或形象不一致时，将问题结果退回重新生成。" },
        { title: "绑定骨骼生成分镜", detail: "将通过检查的多角度形象绑定到动作骨骼，按模板中的镜头动作生成用户在不同场景下的演出片段。" },
        { title: "歌词—音频强制对齐（Lyrics-to-Audio Alignment）", detail: "AI 歌曲输出有歌词文本和完整音频，但歌词没有时间码。将已知歌词与歌曲音频输入歌词—音频强制对齐模型，由模型在歌声中定位每句歌词对应的时间区间，生成带时间戳的字幕，再据此切分音频片段；这一步是把歌词对齐到已有歌声，不是重新识别或生成歌词。" },
        { title: "匹配镜头并合成 MV", detail: "把切分后的音乐片段作为分镜节奏点，与对应动作视频匹配、排序并合成，输出与歌曲节奏和歌词段落相对应的音乐 MV。" },
      ] },
      { label: "关键难点与处理", cards: [
        { title: "多角度肖像容易出现形象漂移", problem: "同一个用户在正面、侧面或不同镜头中，可能出现脸部特征、发型或服饰不一致，后续绑定动作后会更明显。", solution: "将身份参考、场景提示词和服饰提示词纳入多角度形象生成，并增加审核 Agent 检查；不合格结果退回重生成，再进入骨骼绑定。", check: "对照多角度肖像及相邻分镜，检查身份特征、服装和场景连续性。" },
        { title: "歌词—音频强制对齐：定位每句歌词在歌声中的时间", problem: "歌曲生成接口返回歌词文本和整段音频，却没有逐句时间码。直接按固定时长切歌，切点可能落在一句歌词中间，镜头也就无法跟随歌词段落变化。", solution: "部署 Lyrics-to-Audio Alignment（歌词到音频的强制对齐）模型，把已知歌词作为文本条件与歌曲音频一起输入，计算歌词片段在歌声里的起止时间；再按时间区间切分音频，并将音频片段与动作分镜对应。", check: "抽查歌词片段的起止时间、音频切片边界和对应镜头，确认字幕、声音与画面按同一时间线衔接。" },
        { title: "视频生成等待时间过长", problem: "多镜头生成会累积推理耗时，用户等待时间影响创作体验。", solution: "与算法一起调整外部模型选型及推理规格，并优化生成帧数、帧率和清晰度等设置，在速度与成片观感间取平衡；视频生成 RTF 从 42 降至约 8。", check: "对比优化前后的生成耗时与成片可用性；RTF 的统计口径以项目实际记录为准。" },
      ] },
      { label: "AI 辅助设计｜从 Logo 到整套 App", process: [
        { title: "先确定产品和视觉方向", detail: "由 PRD 与核心用户任务确定页面范围，从 Logo 和 App 首页开始，让 AI 产出可讨论的第一版视觉稿。" },
        { title: "用 Figma MCP 延展页面", detail: "通过 AI 调用 Figma MCP 生成和调整界面，将确认的视觉方向延展到主要页面与关键状态，而不是逐屏从空白开始。" },
        { title: "整理可复用的设计规范", detail: "把确认后的颜色、字体、组件、间距和页面规则整理成统一规范，作为后续页面生成和修改的约束。" },
        { title: "按规范验收与返修", detail: "逐页检查信息层级、组件一致性、关键流程和状态覆盖；把问题反馈给 AI 修改，直到整套设计满足产品方案。" },
      ] },
      { label: "项目沉淀", cards: [
        { title: "AI 视频工作流要先把素材变成结构", text: "把模板拆成动作、场景、服饰和分镜，再组织用户形象生成、质量检查、歌词时间对齐、音频切片与镜头合成。问题因此能定位到具体环节，而不只是反复重跑整支视频。" },
        { title: "AI 参与 UI 设计仍需要产品规范和验收", text: "从 Logo 与首页建立视觉基线，经 Figma MCP 扩展页面，再沉淀设计规范并逐页验收。AI 可以加快初稿和迭代，但页面覆盖、交互正确性与整体一致性仍需要产品负责人把关。" },
      ] },
    ],
  },
  {
    id: "meeting-workflow", title: "倾耳 / AI 会议记录产品", short: "把会议录音整理成共识、行动项，并延展为 PPT、信息图与 H5",
    category: "Work", source: "company", period: "2026", status: "工作项目", role: "Skill 生成链路与模板体系 / 后台推荐、审核与分发",
    result: "搭建多产物 Skill 工作流及模板管理、推荐与审核分发后台",
    url: "https://apps.apple.com/cn/app/%E5%80%BE%E8%80%B3-ai%E4%BC%9A%E8%AE%AE%E7%BA%AA%E8%A6%81%E7%A5%9E%E5%99%A8-%E4%BC%9A%E8%AE%AE%E8%AE%B0%E5%BD%95%E5%8A%A9%E6%89%8B-%E5%BD%95%E9%9F%B3%E8%BD%AC%E6%96%87%E5%AD%97%E6%80%BB%E7%BB%93/id6759899164",
    tags: ["Skill工作流", "管理后台搭建", "会议转PPT", "信息图", "H5"],
    gallery: [
      { src: "/images/portfolio/meeting-workflow-template-library-redacted.png", alt: "PPT 生产模板库后台截图，已遮挡账户名和模板 ID", label: "01 / PPT 生产模板库" },
      { src: "/images/portfolio/meeting-workflow-explore-management-redacted.png", alt: "探索页资源管理后台截图，已遮挡账户名、资源 ID 和入库时间", label: "02 / 探索页资源管理" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/63/bd/c6/63bdc6b0-e25e-52ce-da3c-ef28d0da5ceb/1-_U5f55_U97f3_U5b9e_U65f6_U8f6c_U6587_U5b57-_U6d45_U8272AI-_U539f_U5c3a_U5bf8.png/1242x2208bb.jpg", alt: "倾耳应用录音实时转写截图", label: "03 / 录音与实时转写" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/03/42/e5/0342e530-5026-9b23-2398-002d0e2ac19b/68AEBA2A-EE2D-4D56-BFE1-94A977C072FF.png/1242x2208bb.jpg", alt: "倾耳应用会议内容处理截图", label: "04 / 会议内容处理" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/c0/22/40/c02240c6-520a-6752-9a88-80d6580d3946/3.png/1242x2208bb.jpg", alt: "倾耳应用 AI 会议纪要截图", label: "05 / AI 会议纪要" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/50/99/b7/5099b7a6-29df-c939-502f-de859bcfc276/4.png/1242x2208bb.jpg", alt: "倾耳应用会议总结截图", label: "06 / 会议总结" },
      { src: "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/52/d9/80/52d9802e-2a35-03f6-de9c-6c1d07914e7a/5.png/1242x2208bb.jpg", alt: "倾耳应用会议内容导出截图", label: "07 / 内容导出" },
    ],
    sections: [
      { label: "项目概览", text: "办公人群每周要处理大量会议。只靠手写记录或基础录音转写，会后仍要重新判断哪些已经确定、哪些仍有分歧、谁要跟进以及何时完成。倾耳将会议录音整理为可继续使用的结构化内容，并按不同场景生成 H5、PPT、信息图等产物；这些产物需要匹配不同的行业与表达方式，因此还需要一套能持续生成、管理和复用模板的工作流。" },
      { label: "本人负责范围", text: "我的工作分为两部分：", cards: [
        { title: "01｜设计产物生成 Skill 与行业模板", text: "PPT、信息图和 H5 都需要适配具体行业与使用场景的模板。我负责设计对应的 Skill 生成链路，让会议内容能依据产物类型、行业特点和视觉要求，生成可用的模板与内容表达。" },
        { title: "02｜用 AI 搭建内部模板管理后台", text: "我借助 AI 搭建模板管理、审核与排序后台，梳理模板上传、标签维护、推荐和分发流程；开发提供接口并协助联调上线，同时审核我提交的模板内容后发布。" },
      ] },
      { label: "Skill 生产链路｜统一内容，适配不同产物", text: "难点在于不能让模型一次性“写完就交”：会议事实要稳定，行业表达要匹配，PPT 多页还要维持统一视觉，信息图又必须采用不同的信息组织方式。链路因此拆成内容导演、参考图匹配、视觉解析、基准页、产物延展和审核几个阶段，逐段约束并检查。", process: [
        { title: "会议理解与内容导演", detail: "从会议主题和转写中整理角色、讨论主题、共识、确定项、未确定项、待解决事项、责任人与截止时间，形成各类产物共用的内容底稿。" },
        { title: "按行业与产物匹配参考图", detail: "依据内容导演中的行业、职业、主题和场景标签匹配视觉参考图；参考图提供风格与版式方向，不替代会议事实。" },
        { title: "解析视觉风格并生成基准页", detail: "拆解参考图的色彩、字体、间距、插画与排版方式，结合对应行业表达要求，先生成一页基准视觉模板，确认后再延展整套内容。" },
        { title: "延展为不同产物", detail: "PPT 从基准页延展为 5 页：1 页封面、3 页内容和 1 页封底；信息图生成 1 页，并按主题与场景确定横版、竖版或方版；H5 沿用内容底稿，组织为适合阅读与互动的页面。" },
        { title: "回读产物、封装并补齐标签", detail: "AI 再读取生成的 PPT 与信息图，提取行业、职业等标签，用于真实用户生成链路中的模板匹配；同时由脚本将 5 页 PPT 封装为 PPTX 文件。" },
        { title: "本地审核后调用 MCP 上线", detail: "本地审核 Agent 检查模板内容与标签；通过后调用 MCP 接口，将模板和相关数据提交到后台分发上线。开发提供接口并协助联调与发布。" },
      ] },
      { label: "后台管理｜审核内容与运营排序", text: "后台与 Skill 生产链路分工明确：Skill 负责产出并通过 MCP 提交数据，内部管理后台负责接收、审核和安排前台呈现。", cards: [
        { title: "模板审核管理", text: "AI 辅助搭建的内部审核后台接收 MCP 上线流程传入的模板、预览和标签数据，供审核人员集中检查、维护并完成发布管理。" },
        { title: "探索页与推荐排序", text: "探索页支持按前台运营展示需要动态编排模板；排序结合模板周使用量、周下载量、周分享量等实际数据，以及运营人员提供的热点信息，形成推荐顺序后再上线。" },
      ] },
    ],
  },
  {
    id: "ai-ppt-lab", title: "课映 / AI互动教学课件", short: "面向教辅场景，把课件从“生成页面”推进到可互动的教学体验",
    category: "Lab", source: "personal", period: "2026", status: "持续迭代", role: "AI Native 产品主导 / 教学场景设计 / 互动课件生成策略",
    result: "形成从教学目标、大纲到多类型互动课件的生成链路，并完成预览与编辑体验",
    url: "https://keying.vercel.app", tags: ["教学行业", "AI课件", "HTML转PPT"],
    gallery: [
      { src: "/images/portfolio/ai-ppt-lab/01-course-builder-entry-redacted.png", alt: "课映 AI 课件生成首页：课程需求输入与课件入口，账户邮箱已隐藏", label: "01 / 课程需求输入与生成入口" },
      { src: "/images/portfolio/ai-ppt-lab/02-requirement-analysis.png", alt: "课映 AI 正在分析课程需求的生成准备界面", label: "02 / Agent 分析课程需求" },
    ],
    sections: [
      { label: "项目背景", cards: [
        { title: "通用 AI PPT：大纲＋模板", text: "常见做法是输入主题、生成大纲，再为页面匹配模板。这条路径适合常规演示稿，但默认内容可以放进静态页面，难以表达教学过程中的操作与反馈。" },
        { title: "教辅场景：讲清知识，也要能互动", text: "公式推演、现象观察和空间关系等内容，常需要分步讲解、操作验证或即时练习。单一套模板难适应不同课堂活动；静态页面也不总能直观解释抽象知识。" },
      ] },
      { label: "核心问题", text: "如何把课程目标和知识内容，转成适合讲解、练习、探究与协作的课件？不同页面又该采用什么生成方式、呈现形式和反馈机制？" },
      { label: "教学方式与课件表达", text: "先按课堂要完成的事情选页面，再决定页面结构和交互。", rows: [
        { method: "讲解", goal: "理解概念、公式与步骤", presentation: "讲解页：分步推导、图解、例题" },
        { method: "测验", goal: "检查掌握情况，发现误区", presentation: "测验页：题目、作答、答案与反馈" },
        { method: "互动探究", goal: "观察变量关系、验证假设", presentation: "互动页：模拟、图解与可操作控件" },
        { method: "项目任务（PBL）", goal: "把知识用于真实任务", presentation: "任务页：角色、里程碑、任务与交付物" },
        { method: "讨论活动", goal: "表达观点、比较不同方案", presentation: "讨论页：问题提示、分组交流与记录" },
      ] },
      { label: "整体生成流程", text: "从教学输入开始，先定目标和结构，再按页面类型生成；生成后进入预览、校验与修改。", process: [
        { title: "收集教学输入", detail: "主题、教材或已有材料；信息不足时先补充关键条件" },
        { title: "明确学习目标", detail: "说明学生需要理解什么、能够完成什么" },
        { title: "组织课程大纲", detail: "按章节和教学节点排序，并标记讲解、练习、探究或应用" },
        { title: "选择页面类型", detail: "为每个节点确定讲解、测验、互动、项目任务或讨论形式" },
        { title: "逐页生成与校验", detail: "按页面规格生成内容和所需素材，检查结构与交互配置" },
        { title: "预览、编辑与导出", detail: "检查知识表达和操作反馈，再由教师调整并继续使用" },
      ] },
      { label: "不同课件如何生成与呈现", text: "页面类型不同，生成结果也不同：普通内容页用结构化页面数据渲染；需要操作的内容再生成对应的互动场景。", mappings: [
        { title: "讲解与测验", input: "知识点、讲解顺序或题目与答案", output: "按页面组件呈现；测验在作答后显示结果与反馈" },
        { title: "互动探究", input: "Widget 类型、场景说明和参数（outline）", output: "生成对应 HTML 场景，在隔离的 iframe 中运行并响应操作" },
        { title: "项目任务（PBL）", input: "情境、角色、阶段、任务和交付要求", output: "按任务顺序展示阶段进度与待完成事项" },
        { title: "讨论活动", input: "讨论问题、分组方式和记录字段", output: "呈现讨论提示与记录区域，便于课堂表达和汇总" },
      ] },
      { label: "关键问题与处理", cards: [
        { title: "通用模板装不下学科差异", problem: "同一主题下，有的知识要解释概念，有的要推导公式，还有的需要学生亲手验证。全部套成相同页面，教学步骤容易被压平。", solution: "在课程大纲节点上标明教学目的和页面类型，再分别生成讲解、练习或探究页面；教师可以预览并修改。", check: "检查页面是否对应学习目标，例题、练习与知识点是否衔接。" },
        { title: "互动代码与页面配置可能对不上", problem: "自由生成的 HTML/脚本可能缺少页面需要的参数，或控件能操作却没有正确反馈。", solution: "先约定 widget 类型、outline 和配置字段，再生成场景内容；独立校验脚本语法，并将页面放在 sandbox iframe 中运行。课堂动作使用单独的数据协议。", check: "逐项试操作控件，确认状态变化、反馈和页面通信符合预期。" },
        { title: "PBL 规划容易缺角色或任务顺序", problem: "任务链较长时，生成结果可能漏掉角色、里程碑，或前后顺序不一致。", solution: "先输出一份结构化规划，再由程序校验并补齐角色、里程碑、任务状态和顺序，避免依赖多轮工具调用逐段拼接。", check: "核对每个阶段都有负责人、任务和交付要求，且可以按顺序推进。" },
      ] },
      { label: "可复用经验", cards: [
        { title: "哪些场景适合互动课件", text: "当知识需要分步推导、观察变量变化、模拟实验、即时测验或团队完成项目时，互动课件比单纯换模板更能承载过程。纯信息传达、无需操作的内容，仍可使用普通讲解页。" },
        { title: "如何设计一份可互动课件", text: "先写清学习目标，再把课程拆成教学节点；逐节点选择页面类型，定义所需数据、操作和反馈；最后分别校验知识内容、交互行为与课堂流程。互动不是装饰动画，而是围绕学习任务设计的操作和反馈。" },
      ] },
    ],
  },
  {
    id: "heara", title: "Heara / 地球声音地图", short: "从 ASMR 与旅行出发，做一张可以聆听的地球，寻找远方真实发生的声音。",
    category: "Lab", source: "personal", period: "2026", status: "已完成", role: "独立负责产品策划、整体设计、开发推进与上线，并完成声音素材搜集、来源核验及授权沟通",
    result: "21 条来源可核验录音 / 7 大洲 / 中英日完整体验",
    tags: ["地图 × 音频交互", "Three.js", "ASMR"],
    url: "https://heara-earth.vercel.app/",
    gallery: [
      { src: "/assets/heara/screens/heara-map-16x9.jpg", alt: "Heara 地球地图与卡伦堡海浪地点播放界面", label: "01 / 地球探索与地点聆听" },
      { src: "/assets/heara/screens/heara-live-16x9.jpg", alt: "Heara 全球现场录音目录、地区与声音类型筛选界面", label: "02 / 全球录音与地点筛选" },
      { src: "/assets/heara/screens/heara-immersive-16x9.jpg", alt: "Heara 卡伦堡海浪沉浸式地点聆听界面", label: "03 / 沉浸式地点聆听" },
    ],
    sections: [
      { label: "S / 项目初心", text: "我平时会听 ASMR 放松、助眠，也一直喜欢旅行。后来我把这两件事放在一起想：如果打开一张地球，能不能不只看见远方，还能听见那里真实发生的声音？甚至在某一刻，听见地球另一端正在发生的声音——让聆听成为一次不必启程的旅行。Heara 就从这个念头开始。" },
      { label: "T / 我的职责", text: "从产品策划、整体体验与视觉设计，到开发推进和上线，我独立负责 Heara 的完整落地；声音素材也由我逐条搜集、核验来源，并与相关方沟通授权。" },
      { label: "A / 核心产品决策", text: "选择“地球地图 → 地点档案 → 沉浸聆听”作为主路径，而不是先做声音列表：地图负责发现，地点故事解释声音的来处，沉浸页承接连续聆听。并行设计“推荐”与“全球录音”两种入口，再以地区和声音类型筛选，兼顾有目的的探索与偶遇。" },
      { label: "A / 特色交互设计", text: "地图光点、地点卡片、地点故事和播放器始终围绕同一个地点变化：切换地点，视角、背景、介绍和声音也一起切换；进入沉浸页后，还能继续听上一站或下一站。浏览地图不会突然响起声音，用户选中地点后仍由自己决定何时播放。" },
      { label: "A / 难点一：让 3D 地球有层次，也能流畅操作", text: "难点不只是把地球做成立体，而是让它既看得出昼夜、云层和大气，又能清楚地点位，还不能一直空转消耗资源。我用 Three.js 分层组织地表、云层与大气，再单独调太阳边缘 Shader，做出暗面冷蓝、日照侧暖金的方向感；地球静止一段时间后暂停持续渲染，镜头交互时再恢复。" },
      { label: "A / 难点二：让声纹跟着真实声音变化", text: "最初的声纹虽然会动，但主要是按时间起伏，和用户听到的音频关联不强。我把当前播放音频接入 Web Audio 分析，读取波形和频谱，让声线振幅、粒子强弱随声音变化；暂停时声纹也回到安静的静态状态。" },
      { label: "A / 难点三：怎样听见此刻的远方", text: "“听见地球另一端此刻正在发生的声音”是项目最初的愿望，但真正的在线直播源不只是找到一个播放地址：还要确认它来自哪里、能否稳定访问、是否允许公开播放。首版没有把预录现场声说成直播，而是先收录来源和授权可核验的真实地点录音，覆盖七大洲；真正的远端实时直播，仍是这个方向可以继续探索的一步。" },
      { label: "R / 交付与技术实现", text: "交付中英日多语言网站，首批收录 21 条来源可追溯录音，覆盖七大洲，打通地图探索、地点叙事与沉浸聆听。网站以 Astro、React、TypeScript 构建；react-globe.gl / Three.js 实现交互地球，Howler 与 Zustand 管理播放，Web Audio 分析当前音频并驱动声纹。" },
    ],
  },
  {
    id: "baoda", title: "暴打老板", short: "把工作里的烦闷，变成桌面上一记像素反馈。",
    category: "Lab", source: "personal", period: "2026", status: "可体验", role: "独立产品定义 / 交互设计 / AI 协作交付",
    result: "macOS / Windows 客户端 / 自定义角色 / 可分享输入成就海报",
    tags: ["像素桌宠", "客户端", "多平台客户端"], cover: "/assets/baoda-office.webp",
    url: "https://baoda-boss-website.vercel.app/",
    gallery: [
      { src: "/assets/portfolio/baoda/01-home.jpg", alt: "暴打老板像素桌宠产品介绍首页", label: "01 / 产品定位与桌面陪伴" },
      { src: "/assets/portfolio/baoda/02-play.jpg", alt: "暴打老板键盘与鼠标互动玩法介绍", label: "02 / 键盘触发与像素互动" },
      { src: "/assets/portfolio/baoda/03-install.jpg", alt: "暴打老板客户端安装与首次使用说明页面", label: "03 / 安装与首次使用" },
    ],
    sections: [
      { label: "S / 背景与问题", text: "工作中的烦闷常常很轻，却会反复累积；专门打开一个解压应用又会打断手头任务。桌面宠物通常提供陪伴，但我想继续追问：能不能把用户正在做的事本身，转化成即时、轻量、带一点幽默感的反馈？" },
      { label: "T / 目标与职责", text: "目标是在不切换工作流的前提下，让敲键盘、点击或拖动都能触发短促而有反馈的互动。我独立完成产品定义、核心交互和体验取舍，并通过 AI coding agent 协作实现与打包验证。" },
      { label: "A / 难点一：怎样让每次敲击都够爽", text: "敲键盘时，桌宠会出现受击动作，同时播放撞击音效；连续输入还会积累连击，并在特定时机触发暴击。为了不让每次反馈都像重复播放同一段动画，我把受击方向、音效和老板求饶的台词都做成随机组合，让动作、声音和文字一起变化。" },
      { label: "A / 难点二：角色既要有得选，也能自己做", text: "只有一个老板反复挨打，很快就会失去新鲜感。我准备了多种可切换角色，并配套角色制作 Skill：用户可以制作自己喜欢的小人，按角色素材规范打包后导入桌面宠物使用。" },
      { label: "A / 难点三：让一套桌宠体验跑在 Mac 和 Windows", text: "桌宠依赖透明置顶窗口和全局键盘事件，不同系统的窗口行为、键盘监听与安装包都不完全一样。我用 Electron 承载共用的产品界面和互动，再分别处理 macOS、Windows 的系统接入与打包配置，让用户能在两种桌面环境里使用。" },
      { label: "A / 难点四：连续敲击时，动画不能乱成一团", text: "角色帧按角色、键帽、粒子拆成三层，按同一帧序号叠加，方便键帽和撞击特效分别调度；素材也从 128×128 重制为 384×384，避免放进桌面窗口后发糊。快速连续输入时不复制角色实例，而是保留一个角色主体、限制同时飞出的键帽数量，让新一击接得上，画面也不会被动画塞满。" },
      { label: "A / 让解压之外还有一点成就感", text: "我还加入了键盘输入统计：把每天的键盘活动换算成估算输出字数，按日、周、月、年查看，并生成可以保存和分享的成绩海报。这样它不只是敲一下、笑一下的桌面玩具，也给用户留下了可回看、可晒出的工作记录。" },
      { label: "R / 项目经验一：自己走通客户端落地", text: "从产品方案、界面设计到 Electron 客户端实现和 macOS / Windows 打包，我完整走了一遍桌面客户端的落地过程。现在我会把系统窗口、键盘事件、平台差异和安装包构建一起纳入产品设计，而不是等功能做完才补客户端适配。" },
      { label: "R / 项目经验二：角色动画与素材制作", text: "这次让我摸清了小尺寸角色动画的制作要点：角色、键帽和粒子分层，但帧序必须对齐；关键碰撞帧要在最终显示尺寸下检查；连续输入则要控制角色实例和特效数量。素材拆得清楚，运行时才有空间组合出变化，也更容易逐层调整。" },
    ],
  },
  {
    id: "mainline-rush", title: "主线突进 / 虚数潜航艇", short: "前方的敌人锁定了你。现在变道躲开，还是等它出手，再用重炮反击？",
    category: "Lab", source: "personal", period: "2026", status: "在线试玩",
    role: "驾驶与战斗玩法设计、关卡编排、网页端开发",
    result: "32 章可自由挑战，每章 9 波战斗，支持触屏和键盘操作",
    tags: ["FGO 同人", "驾驶射击", "Three.js"],
    url: "https://mainline-rush.zxi8861.chatgpt.site/", visitLabel: "在线试玩",
    gallery: [
      { src: "/assets/portfolio/mainline-rush/01-fuyuki.jpg", alt: "从虚数潜航艇驾驶舱看向冬木街道，骷髅兵向车头逼近，路面亮起红色预警线", label: "01 / 冬木街道上的第一波交战" },
      { src: "/assets/portfolio/mainline-rush/02-counter.jpg", alt: "雪山前的冰雪之狼锁定车道，机炮射出蓝色曳光，右侧显示迎击按钮", label: "02 / 冰雪之狼锁定车道，等待反击时机" },
      { src: "/assets/portfolio/mainline-rush/03-mods.jpg", alt: "第二波结束后的三张改装卡，分别是重型撞角、电弧炮和动能回收", label: "03 / 波次间选择本局改装" },
      { src: "/assets/portfolio/mainline-rush/04-garage.jpg", alt: "虚数潜航艇强化面板列出动力核心、复合装甲与充能回路的升级花费", label: "04 / 用沿途收集的 QP 强化潜航艇" },
    ],
    sections: [
      { label: "玩法起点", text: "把 FGO 主线里的冬木、奥尔良和北欧做成可以亲自驾驶穿过的关卡。玩家从驾驶舱看出去，前方既是要走的路，也是战场。左右移动能躲避攻击，也能主动撞向敌人。" },
      { label: "一局怎么玩", flow: ["选章出发", "撞击迎敌", "途中改装", "追击首领"], text: "潜航艇自动前进，机炮扫射两侧。用 A / D 或拖动屏幕切换位置，按 J 发射重炮。攒满能量后按 E 冲刺，可以冲散敌群、清除来袭攻击，顺路吸取各条车道的 QP。" },
      { label: "机炮已经自动开火，玩家还要做什么？", cards: [
        { title: "看路线，决定躲还是撞", text: "敌人锁定的是当时的车道。两条红线亮起后，横移就能避开这一击。若前方有机会撞散敌群，也可以留在原地准备迎击。" },
        { title: "看动作，决定何时开炮", text: "敌人蓄力时开炮能打断攻击。再等一拍，等它出手后、命中前开炮，就能触发完美反击，波及周围敌人，获得更多冲刺能量。" },
      ] },
      { label: "两种升级，各自解决什么问题", text: "第 2、4、6、8 波后有改装机会。选重型撞角，就多找机会正面撞击。选电弧炮，则能一次打到多个目标。这些选择只影响当局。回到主界面，沿途收集的 QP 还能永久提升动力、装甲和充能能力。" },
      { label: "设计复盘", text: "战斗节奏快，玩家很少有时间低头看数值。于是把危险范围画在路面上，用敌人的蓄力动作提示时机，再用金色冲击波、蓝色曳光和紫色电弧区分攻击来源。视线留在前方，就能做出下一次判断。" },
    ],
  },
  {
    id: "furry-miles", title: "毛茸茸的远方 / Furry Miles", short: "同一段山路，可以慢慢看风景，也可以和七位对手抢第一个弯。",
    category: "Lab", source: "personal", period: "2026", status: "在线试玩",
    role: "赛道与竞速规则设计、角色交互、网页端开发",
    result: "4 条主题路线，16 个旅行目的地，支持单人旅行和八人竞速",
    tags: ["休闲竞速", "道具赛", "Three.js"],
    url: "https://furry-miles.zxi8861.chatgpt.site/", visitLabel: "在线试玩",
    gallery: [
      { src: "/assets/portfolio/furry-miles/01-snow.jpg", alt: "暮雪山巅封面上的小浣熊和四条路线，下方可选单人滑行与八人赛事", label: "01 / 选旅行伙伴，领一张单人或竞赛车票" },
      { src: "/assets/portfolio/furry-miles/02-race.jpg", alt: "暮雪山巅欢乐道具赛的八位滑雪选手一同冲出起跑线", label: "02 / 欢乐道具赛，八位选手同时出发" },
      { src: "/assets/portfolio/furry-miles/03-fork.jpg", alt: "小狐狸驾车来到秋日山路的岔口，路牌指向谷底连弯与山脊速降", label: "03 / 在谷底连弯与山脊速降之间选路" },
      { src: "/assets/portfolio/furry-miles/04-river.jpg", alt: "小水獭划着皮艇沿山谷河道冲刺，前方有跃出水面的鱼", label: "04 / 小水獭的溪谷漂流" },
      { src: "/assets/portfolio/furry-miles/05-selfie.jpg", alt: "漂流终点的纪念卡展示小水獭自拍、本次用时、星星和得分", label: "05 / 到站后收下这次旅行的自拍" },
    ],
    sections: [
      { label: "一条赛道，两种心情", text: "有时打开游戏只想划一段水，看鱼从船边跃过。有时又想看看，刚刚那个弯能不能过得更快。把这两种玩法放在同一条路上，出发时用两张车票来选。" },
      { label: "从车票选择节奏", cards: [
        { title: "黄票 · 单人旅行", text: "一趟 1 公里，可以沿星轨练习跳跃和冲刺。切到自由旅行后，关掉计分和擦边减速，沿途仍能遇见小动物、选路和拍照。" },
        { title: "红票 · 八人赛事", text: "与七位虚拟对手同场跑三圈。经典竞速比用时，欢乐道具赛能攻防，四季锦标赛则把四站的成绩累加排名。" },
      ] },
      { label: "新手能过弯，熟手怎么拉开差距？", process: [
        { title: "把方向交给玩家，把跟弯交给游戏", detail: "角色自动前进并跟随道路转弯。擦到边缘只会短暂减速，回到路中间即可恢复。滑雪、漂流、骑行和自驾共用这套操作。" },
        { title: "让松手的时机也有价值", detail: "沿箭头向弯道内侧压，等提示变绿再松手，就能触发小喷并补充冲刺能量。跟车时等气流变金，再从侧面切出去，还能借风超车。" },
      ] },
      { label: "岔路决定最后一张照片", flow: ["选路线", "两次选路", "抵达终点", "收藏自拍"], text: "每条路线在 190 米和 590 米各有一次选择。两次选择组合出四个终点，四条路线一共能收集 16 张自拍。下一趟想去哪里，可以先翻手帐看缺哪张照片。" },
      { label: "设计复盘", text: "把单人最高分、赛事用时和旅行相册分开记录。想争名次的人可以反复练同一个弯，喜欢探索的人也有理由在下一个路口拐向另一边。" },
    ],
  },
  {
    id: "home-anywhere", title: "Home Anywhere / 3D 家装", short: "把沙发挪到窗边，再坐下来看看，从这里能看见多少中央公园。",
    category: "Lab", source: "personal", period: "2026", status: "在线试玩",
    role: "住宅场景策划、家装编辑与漫步交互设计、网页端开发",
    result: "13 处旅居住宅，支持自选户型、室内外布置和独立存档",
    tags: ["环球旅居", "自由装修", "Three.js"],
    url: "https://home-anywhere.zxi8861.chatgpt.site/", visitLabel: "在线试玩",
    gallery: [
      { src: "/assets/portfolio/home-anywhere/01-living.jpg", alt: "曼哈顿公寓客厅全景，阳光从面向中央公园的落地窗照进来", label: "01 / 从客厅望向纽约中央公园" },
      { src: "/assets/portfolio/home-anywhere/02-furniture.jpg", alt: "全景顶层的立体户型和家具目录，可选座椅、落地灯与绿植", label: "02 / 在立体户型中挑选和摆放家具" },
      { src: "/assets/portfolio/home-anywhere/03-walls.jpg", alt: "俯视图展示房间与走道，右侧可选择内墙的高度或拆除隔墙", label: "03 / 切到俯视图调整隔墙" },
      { src: "/assets/portfolio/home-anywhere/04-decor.jpg", alt: "装修面板展示整屋风格、分房间设置和材质色板", label: "04 / 选择整屋风格，再按房间调整材质" },
      { src: "/assets/portfolio/home-anywhere/05-paris.jpg", alt: "巴黎左岸住宅的三角钢琴与绿色沙发，拱窗外是落日中的埃菲尔铁塔", label: "05 / 黄昏时分的巴黎左岸音乐客厅" },
    ],
    sections: [
      { label: "从窗边开始", text: "第一次进屋，视角停在窗边的座位上。可以走到露台，挑张唱片，或换一座城市住上片刻。游戏没有货币、任务和倒计时，看到想改的地方，随时就能开始布置。" },
      { label: "从看房到试住", flow: ["选住宅", "改户型", "摆家具", "走进房间"], text: "从曼哈顿顶层、巴黎左岸到乌布庭院，每处住宅都有自己的格局和窗景。可以沿用现成布置，也可以重新组合卧室、起居空间和厨卫。" },
      { label: "平面图上放得下，住进去合适吗？", cards: [
        { title: "俯视时，先看空间关系", text: "在俯视图里拖出隔墙，绿色表示可放置，红色提示长度不足或有阻挡。家具可以移动、旋转、换色，放不下时会回到原位。" },
        { title: "坐下后，再看真实视线", text: "切回漫步模式，从门厅走到沙发旁，按 E 坐下。茶几会不会挡路，椅背会不会挡住窗景，换到人的视角更容易判断。" },
      ] },
      { label: "让窗景也有远近", text: "走近落地窗时，近处的树和楼房应该比远处的天际线移动得更快。近处街道、树木和车船放进三维场景，远处地标用全景插画表现。转头看窗户两侧，也能看到街区沿着建筑延伸。" },
      { label: "设计复盘", text: "换城市和改户型都值得试一试，前提是还能回到自己布置好的家。每个地点按户型分别存档，局部调整可以撤销、重做，换设备前也能导出整份布置。" },
    ],
  },
  {
    id: "lingua-float", title: "LinguaFloat / 本地实时字幕", short: "把 Mac 系统音频转成可阅读、可回看的双语悬浮字幕",
    category: "Lab", source: "personal", period: "2026", status: "macOS 本机版本", role: "个人产品定义 / 交互与流程改造 / AI 协作开发",
    result: "实现本地识别、翻译与悬浮字幕链路；端到端延迟和离线稳定性待专项实测",
    tags: ["实时字幕", "本地模型", "客户端"],
    sections: [
      { label: "S / 背景与问题", text: "看外语视频、参加跨语言会议时，用户往往要在原声、翻译工具和字幕窗口之间来回切换。我的目标是让系统正在播放的声音直接变成屏幕上的原文与中文译文，同时尽量不把音频和字幕内容送到云端。" },
      { label: "T / 我的职责", text: "我负责产品目标、使用流程和交互方案，并与 AI coding agent 协作完成 macOS 应用改造、安装与运行验证。需要说明的是：LinguaFloat 基于 KazKozDev/live-translation 的 MIT 开源项目二次开发，不是从零编写；上游许可与来源声明保留在项目仓库中。" },
      { label: "A / 核心产品决策", cards: [
        { title: "优先本地处理", text: "系统音频经 BlackHole 输入，MLX Whisper 负责语音识别，本机 Ollama / Gemma 负责翻译。选本地模型而不是云 API，优先回应隐私和断网使用诉求；首次安装与下载模型仍需要网络。" },
        { title: "同一份字幕，两种阅读方式", text: "双栏模式便于对照原文和译文；字幕模式突出当前译文，也可打开原文。用户可以按场景切换，不必在“学习对照”和“看视频”之间接受同一种排版。" },
        { title: "历史要能回看和带走", text: "字幕按会话保存，可继续查看、恢复会话并导出文本或字幕文件；直播阅读与事后整理不再是两条互不相干的路径。" },
      ] },
      { label: "A / 难点与解决方案", cards: [
        { title: "系统音频怎么进入应用", text: "macOS 不直接把其他应用的播放音频交给普通应用。通过 BlackHole 虚拟声卡和多输出设备把声音同时送给耳机/扬声器与识别程序，并在界面中说明麦克风权限的用途，避免用户把路由或授权问题误认为识别故障。" },
        { title: "字幕窗口既要能拖，也要能滚", text: "把文字区域完全排除在拖动之外会导致窗口难以移动；让所有鼠标动作都拖窗又会破坏历史阅读。最终让字幕文字区域可拖动窗口，滚轮/触控板继续浏览字幕，滚动条仍独立操作；新字幕到来时回到最新内容。" },
        { title: "实时分段容易丢字、重复或断句", text: "识别采用短语音片段并结合语音活动检测；文本管线再处理相邻片段的重叠、重复和标点，尽量恢复完整句子后再翻译。公开的目标是减少这些问题，不代表所有口音、混合语言和负载下都已通过基准测试。" },
      ] },
      { label: "A / 实现范围与验证边界", text: "应用使用 Python / PyObjC 构建 macOS 悬浮窗，语音识别采用 MLX Whisper，翻译接本机 Ollama / Gemma，并提供安装脚本与模型预下载流程。已在本机检查应用启动、字幕布局切换、设置、历史和导出入口等交互；不同语言的识别准确率、真实播放时的端到端延迟及断网稳定性仍需补齐测试记录。" },
      { label: "R / 阶段结果", text: "形成了带双语与字幕阅读模式、模型与目标语言配置、历史回看和导出能力的 macOS 本地应用，并将项目命名、安装流程和说明文档统一为 LinguaFloat。代码仓库目前为私有，暂不提供公开演示或访问入口；作品集不展示上游旧截图，也不把尚未完成的性能验证包装成结果。" },
    ],
  },
];

function readLocation() {
  const [route, query] = window.location.hash.slice(1).split("?");
  const [slug, detailId] = route.split("/");
  const mode = modes.find((item) => item.toLowerCase() === slug) ?? "Work";
  const selectedId = detailId ?? new URLSearchParams(query).get("selected");
  const selected = projects.find((project) => project.id === selectedId && project.category === mode);
  const first = mode === "Lab" ? "heara" : projects.find((project) => project.category === mode)?.id ?? "ai-ppt";
  return { mode, id: selected?.id ?? first, detail: mode !== "Lab" && Boolean(detailId && selected) };
}

export function HomePage() {
  const [view, setView] = useState(readLocation);
  const scrollRef = useRef<HTMLDivElement>(null);
  const listScroll = useRef(0);
  useEffect(() => {
    const sync = () => setView(readLocation());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const selected = projects.find((project) => project.id === view.id) ?? projects[0];
  const collection = projects.filter((project) => project.category === view.mode);
  const changeMode = (mode: Mode) => {
    listScroll.current = 0;
    window.location.hash = mode.toLowerCase();
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };
  const open = (projectId = selected.id) => {
    listScroll.current = scrollRef.current?.scrollTop ?? 0;
    window.location.hash = `${view.mode.toLowerCase()}/${projectId}`;
    scrollRef.current?.scrollTo(0, 0);
  };
  const back = () => {
    window.location.hash = `${view.mode.toLowerCase()}?selected=${selected.id}`;
    requestAnimationFrame(() => scrollRef.current?.scrollTo(0, listScroll.current));
  };
  const selectLabProject = (projectId: string) => {
    window.location.hash = `lab?selected=${projectId}`;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  return (
    <>
      <TargetCursor spinDuration={2} hideDefaultCursor={false} parallaxOn hoverDuration={0.2} />
      <main className={`portfolio-shell${view.mode === "Notes" ? " notes-layout" : ""}`}>
        <aside className="nav-rail">
          <div className="brand-block">
            <button className="brand-mark cursor-target" onClick={() => changeMode("Work")}>Hsin</button>
            <span className="brand-year">AI PM / PORTFOLIO 2026</span>
          </div>
          <nav className="nav-links" aria-label="主导航">
            {modes.map((mode, index) => (
              <button key={mode} className={`nav-item cursor-target ${view.mode === mode ? "active" : ""}`}
                onClick={() => changeMode(mode)} aria-current={view.mode === mode ? "page" : undefined}>
                <span className="nav-icon">0{index + 1}</span><span>{labels[mode]}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="content-panel">
          <div className="panel-toolbar"><span>// {labels[view.mode]}</span><span>0{modes.indexOf(view.mode) + 1} / INDEX</span></div>
          <div className={`work-index${view.mode === "Lab" ? " lab-index" : ""}`} ref={scrollRef}>
            {view.mode === "Lab" ? <article className="lab-project-view">
              <nav className="lab-project-tabs" role="tablist" aria-label="个人实验项目">
                {collection.map((project, index) => <button
                  key={project.id}
                  id={`lab-tab-${project.id}`}
                  className={`lab-project-tab cursor-target${selected.id === project.id ? " active" : ""}`}
                  role="tab"
                  aria-selected={selected.id === project.id}
                  aria-controls="lab-case-panel"
                  onClick={() => selectLabProject(project.id)}
                >
                  <span>0{index + 1}</span><strong>{project.title}</strong><em>{project.status}</em>
                </button>)}
              </nav>
              <section className="lab-case-detail" id="lab-case-panel" role="tabpanel" aria-labelledby={`lab-tab-${selected.id}`}>
                <span className="eyebrow">PERSONAL PROJECT / {selected.status}</span>
                <h1 className={hasMixedCjkLatin(selected.title) ? "mixed-script-title" : undefined}>{renderTitleText(selected.title)}</h1>
                <p className="case-lede">{selected.short}</p>
                {selected.sections.map((section, index) => <section className="case-section" key={section.label}>
                  <span>0{index + 1} / {section.label}</span><p>{section.text}</p>
                </section>)}
              </section>
            </article> : view.detail ? (
              <article className="case-detail">
                <button className="back-link cursor-target" onClick={back}>← 返回{labels[view.mode]}</button>
                <span className="eyebrow">CASE / {selected.status}</span>
                <h1 className={hasMixedCjkLatin(selected.title) ? "mixed-script-title" : undefined}>{renderTitleText(selected.title)}</h1><p className="case-lede">{selected.short}</p>
                <div className="project-tags" aria-label="项目标签">{selected.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                {selected.sections.map((section, index) => (
                  <section className="case-section" key={section.label}>
                    <span>0{index + 1} / {section.label}</span><p>{section.text}</p>
                  </section>
                ))}
              </article>
            ) : collection.length ? (
              <>
                {view.mode === "Work" ? <section className="portfolio-intro">
                  <span className="eyebrow">AI PRODUCT MANAGER / 6 YEARS</span>
                  <p>6 年产品经验，3 年+ AI 产品经验。聚焦 AI 内容生成与 Agent 应用，做过 AI PPT、AI 设计图、AI 音视频与会议工作流，擅长把模型能力落到生成流程、在线编辑与规模化交付。</p>
                </section> : null}
                <div className="project-list">
                  {collection.map((project, index) => (
                    <article className={`project-card ${selected.id === project.id ? "active" : ""}`} key={project.id}>
                      <button className="project-row cursor-target" onClick={() => setView((current) => ({ ...current, id: project.id }))}
                        aria-pressed={selected.id === project.id}>
                        <span className="project-number">0{index + 1}</span>
                        <span className="project-title-group">
                          {selected.id === project.id ? <Headline text={project.title} className={`project-title project-selected-title${hasMixedCjkLatin(project.title) ? " project-selected-title--mixed" : ""}`} /> : <span className={`project-title${hasMixedCjkLatin(project.title) ? " mixed-script-title" : ""}`}>{renderTitleText(project.title)}</span>}
                          <span className="project-short">{project.short}</span>
                        </span>
                        <span className="project-state">{project.status}</span>
                      </button>
                      {selected.id === project.id ? <div className="project-facts">
                          <p><span>个人职责</span>{project.role}</p><p><span>代表成果</span>{project.result}</p>
                          <div className="project-actions">
                            <button className="text-action cursor-target" onClick={() => open(project.id)}>查看完整案例 ↗</button>
                            {project.url ? <a className="text-action cursor-target" href={project.url} target="_blank" rel="noreferrer">访问线上产品 ↗</a> : null}
                          </div>
                      </div> : null}
                    </article>
                  ))}
                </div>
              </>
            ) : view.mode === "Notes" ? (
              <div className="mode-panel notes-directory-panel"><span className="eyebrow">NOTES & THINKING</span>
                <div className="notes-directory-heading">
                  <span className="eyebrow">01 / 课映</span>
                  <h1>AI PPT 系统原理地图</h1>
                  <p>左侧是阅读目录，右侧查看原理内容。点击目录项可跳转到对应章节。</p>
                </div>
                <nav className="notes-directory" aria-label="课映系统原理目录">
                  {coursewareDirectory.map(([id, label], index) => <a key={id} href={`/knowledge/courseware-system-map.html#${id}`} target="courseware-map" className="cursor-target">
                    <span>{String(index + 1).padStart(2, "0")}</span><strong>{label}</strong><em>↗</em>
                  </a>)}
                </nav>
              </div>
            ) : <Contact />}
          </div>
          <div className="status-bar"><span>ZHANG XINYU / {view.mode.toUpperCase()}</span><span>{view.detail ? "案例档案" : labels[view.mode]}</span></div>
        </section>

        {view.mode === "Notes" ? <section className="preview-panel notes-preview-panel">
          <div className="panel-toolbar"><span>// 课映系统原理</span><span>NOTES / 03</span></div>
          <div className="preview-canvas notes-preview-canvas">
            <iframe
              className="knowledge-map-frame"
              name="courseware-map"
              src="/knowledge/courseware-system-map.html"
              title="课映 AI PPT 系统原理地图"
            />
          </div>
        </section> : view.mode === "Lab" ? <section className="preview-panel project-detail-panel">
          <div className="panel-toolbar"><span>// 项目视觉</span><span>PORTFOLIO / 2026</span></div>
          <div className="project-detail-scroll">
            <div className="project-detail-showcase" key={`Lab-${selected.id}`}>
              {selected.gallery?.length ? <div className={`project-detail-gallery${selected.id === "heara" ? " heara-detail-gallery" : ""}`}>
                {selected.gallery.map((image) => <figure key={image.src}>
                  <img src={image.src} alt={image.alt} />
                  {image.label ? <figcaption>{image.label}</figcaption> : null}
                </figure>)}
              </div> : selected.cover ? <img className="project-detail-cover" src={selected.cover} alt={`${selected.title}项目画面`} /> : <div className="project-visual-empty">尚无项目视觉素材</div>}
              <div className="project-detail-facts">
                <div><span>个人职责</span><p>{selected.role}</p></div>
                <div><span>代表成果</span><p>{selected.result}</p></div>
              </div>
            </div>
          </div>
          {selected.url ? <div className="project-detail-dock"><a className="project-visit-button cursor-target" href={selected.url} target="_blank" rel="noreferrer">去访问 <span aria-hidden="true">↗</span></a></div> : null}
        </section> : view.mode === "Work" ? <section className={`preview-panel${view.detail ? " project-detail-panel" : ""}`}>
          <div className="panel-toolbar"><span>// {view.detail ? "项目视觉" : "项目预览"}</span><span>PORTFOLIO / 2026</span></div>
          {view.detail ? <>
            <div className="project-detail-scroll">
              <div className="project-detail-showcase" key={`${view.mode}-${selected.id}`}>
                {selected.gallery?.length ? <div className="project-detail-gallery">
                  {selected.gallery.map((image) => <figure key={image.src}><img src={image.src} alt={image.alt} />{image.label ? <figcaption>{image.label}</figcaption> : null}</figure>)}
                </div> : selected.cover ? <img className="project-detail-cover" src={selected.cover} alt={`${selected.title}项目画面`} /> : <div className="project-visual-empty">尚无项目视觉素材</div>}
                <div className="project-detail-facts"><div><span>个人职责</span><p>{selected.role}</p></div><div><span>代表成果</span><p>{selected.result}</p></div></div>
              </div>
            </div>
            {selected.url ? <div className="project-detail-dock"><a className="project-visit-button cursor-target" href={selected.url} target="_blank" rel="noreferrer">去访问 <span aria-hidden="true">↗</span></a></div> : null}
          </> : <>
            <div className="preview-canvas editorial-canvas" key={`${view.mode}-${selected.id}`}>
              {selected.gallery?.length ? <div className="project-preview-gallery">
                {selected.gallery.slice(0, 3).map((image) => <img key={image.src} src={image.src} alt={image.alt} />)}
              </div> : selected.cover ? <img className="product-preview-image" src={selected.cover} alt={`${selected.title}产品画面`} /> : <div className="project-visual-empty">尚无项目视觉素材</div>}
            </div>
            {selected.url ? <div className="project-preview-actions"><a className="project-visit-button cursor-target" href={selected.url} target="_blank" rel="noreferrer">去访问 <span aria-hidden="true">↗</span></a></div> : null}
          </>}
        </section> : null}

      </main>
    </>
  );
}

function Headline({ text, className }: { text: string; className?: string }) {
  return <Shuffle text={text} className={className} tag="h1" textAlign="left" duration={0.35} shuffleTimes={1} triggerOnce respectReducedMotion loop={false} />;
}

export function Contact() {
  const [notice, setNotice] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copy = async (value: string) => {
    let success = false;
    try { await navigator.clipboard.writeText(value); success = true; }
    catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      success = document.execCommand("copy");
      field.remove();
    }
    setNotice(success ? "复制成功" : "复制失败，请重试");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 2000);
  };
  return (
    <div className="mode-panel"><span className="eyebrow">CONTACT / 04</span><Headline text="Let’s talk products." />
      <p>可以聊 AI 产品、创意实验与工作流实践，也欢迎作品集反馈。</p>
      <div className="contact-directory">
        <div className="contact-row"><button className="contact-copy cursor-target" onClick={() => copy("ZHANG XINYU")}><span>姓名</span><strong>ZHANG XINYU</strong><span>复制 →</span></button></div>
        <div className="contact-row"><button className="contact-copy cursor-target" onClick={() => copy("zxi8861@gmail.com")}><span>EMAIL</span><strong>zxi8861@gmail.com</strong><span>复制 →</span></button><a href="mailto:zxi8861@gmail.com" aria-label="写邮件">写邮件 ↗</a></div>
        <div className="contact-row"><button className="contact-copy cursor-target" onClick={() => copy("zxi8861-elliot")}><span>GITHUB</span><strong>zxi8861-elliot</strong><span>复制 →</span></button><a href="https://github.com/zxi8861-elliot" target="_blank" rel="noreferrer" aria-label="打开 GitHub">打开 ↗</a></div>
        <div className="contact-row"><button className="contact-copy cursor-target" onClick={() => copy("13273355712")}><span>手机号</span><strong>132-7335-5712</strong><span>复制 →</span></button></div>
        <div className="contact-row"><button className="contact-copy cursor-target" onClick={() => copy("zhangxissr")}><span>微信号</span><strong>zhangxissr</strong><span>复制 →</span></button></div>
      </div>
      {notice ? <div className="system-toast" role="status" aria-live="polite"><span aria-hidden="true">✓</span>{notice}</div> : null}
    </div>
  );
}
