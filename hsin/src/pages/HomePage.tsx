import { useEffect, useRef, useState } from "react";
import Shuffle from "../components/Shuffle";
import TargetCursor from "../components/Target_cursor";
import { publicUrl } from "../lib/publicUrl";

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

const projectData: Project[] = [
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
    id: "isnap", title: "iSnap / 截图与贴图", short: "截一段参考图，原地钉住。切回工作窗口，标过的细节还在眼前。",
    category: "Lab", source: "personal", period: "2026", status: "macOS 本机版本",
    role: "与 Gemini 协作，基于开源项目 Capso 二次开发，调整截图标注与贴图交互",
    result: "在截图选区内完成标注、复制、保存或贴图，贴图可拖动、缩放和双击关闭。",
    tags: ["macOS", "截图标注", "悬浮贴图"],
    gallery: [
      { src: "/images/portfolio/isnap/overview.svg", alt: "iSnap 截图选区、标注工具栏与悬浮贴图示意", label: "01 / 截图与贴图界面示意" },
    ],
    sections: [
      { label: "把常用操作留在选区旁", text: "给同事解释一个界面问题，往往只需要圈出位置、加个序号，再把图发出去。iSnap 把箭头、序号、文字、马赛克等工具放在第一排，第二排随工具切换线宽、字号和颜色。多占一行空间，换来标注时少开几次菜单。按回车就能复制，想留作对照则按 ⌘P 钉住。" },
      { label: "让标注容易看见，也容易改", text: "白底网页和深色编辑器对选框的要求正好相反。选框用黑色衬底托住白色虚线，箭头端点和控制点也保留深色描边。拖动时，可点中的范围比画面上的圆点更大，微调箭头时不用精确瞄准。" },
      { label: "贴图该出现在哪里", text: "局部截图优先沿用选区的位置和宽度，方便切换窗口后继续对照。全屏截图若原地铺开，会挡住接下来的工作，所以改为限制长边、居中显示。用完双击贴图即可关闭。" },
    ],
  },
  {
    id: "ipaste", title: "iPaste / 剪贴板", short: "只记得截图里的一句话？搜几个字，找到原图，也能直接粘贴那段文字。",
    category: "Lab", source: "personal", period: "2026", status: "macOS 本机版本",
    role: "与 Gemini 协作，基于开源项目 Pesty 二次开发，完善图片检索与内容锁定",
    result: "将本地文字识别接入剪贴板历史，支持按图中文字检索、复制和粘贴，并可单独锁定条目或分组。",
    tags: ["macOS", "本地 OCR", "剪贴板历史"],
    gallery: [
      { src: "/images/portfolio/ipaste/overview.svg", alt: "iPaste 剪贴板历史、搜索与图片文字识别示意", label: "01 / 剪贴板检索界面示意" },
    ],
    sections: [
      { label: "用截图里的字找图", text: "复制过几张相似的截图后，缩略图很难区分。iPaste 在后台用 Apple Vision 识别简体中文、繁体中文和英文，把识别结果和原图放在同一条记录里。点击搜索框或按 ⌘F，输入图里记得的几个字就能查找。" },
      { label: "保留原图，也能只取文字", text: "同一张截图，发给同事时需要完整画面，写文档时可能只要其中的文字。图片卡片保留原图操作，另提供复制或粘贴识别文字的入口。已有结果直接复用，还没识别完时也可以主动提取。" },
      { label: "给搜索划一条边界", text: "条目加锁后，搜索只匹配自定义标题和来源应用，正文和图中文字都退出检索。也可以锁住整个置顶板分组。通过 Touch ID 或系统密码验证后临时解锁，面板隐藏时重新上锁。" },
    ],
  },
  {
    id: "penguin-todo", title: "拖延症清单 / 待办与植物日历", short: "先写下一件小事。勾掉它，今天日历里的植物就长一点。",
    category: "Lab", source: "personal", period: "2026", status: "官网可访问",
    role: "与 Gemini 协作设计和开发，串联待办录入、任务笔记、专注计时与植物日历",
    result: "从一句话新建待办，到拆解子任务、计时专注和回看每日进展，都能在同一工作台完成。",
    tags: ["自然语言录入", "任务笔记", "植物日历"],
    url: "https://zxi8861-elliot.github.io/procrastination-todo-web/", visitLabel: "访问官网",
    gallery: [
      { src: "/images/portfolio/penguin-todo/overview.svg", alt: "拖延症清单的待办列表与水彩植物日历示意", label: "01 / 待办与植物日历界面示意" },
    ],
    sections: [
      { label: "先记下来，再补细节", text: "在列表里输入“明天 15:00 开会 #重点 !高”，回车就能建任务，时间、标签和优先级随文字一起识别。只想记一件小事时，两栏就够用。需要准备会议材料时，再展开右侧编辑区。" },
      { label: "把草稿拆成能勾掉的步骤", text: "任务详情可以写 Markdown 笔记、粘贴图片，也能拖动内容块调整顺序。等思路清楚了，框选几行文字就能建子任务，或用“整理正文”生成勾选清单。原来的材料留在任务旁，执行时随手可查。" },
      { label: "让投入的时间也看得见", text: "有些任务要做几天，今天专注了半小时，清单上可能一个勾都没有。把专注计时关联到待办后，一轮计时结束也能浇灌当天的水彩植物。周、月、年视图把日程和植物放在一起，周末还可以导出一张窗台明信片。" },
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
];

export const projects: Project[] = projectData.filter(project => project.source === "personal").map(project => ({
  ...project,
  cover: project.cover && publicUrl(project.cover),
  gallery: project.gallery?.map(image => ({ ...image, src: publicUrl(image.src) })),
  url: project.url && publicUrl(project.url),
}));

function readLocation() {
  const [route, query] = window.location.hash.slice(1).split("?");
  const [slug, detailId] = route.split("/");
  const mode = modes.find((item) => item.toLowerCase() === slug) ?? "Work";
  const selectedId = detailId ?? new URLSearchParams(query).get("selected");
  const selected = projects.find((project) => project.id === selectedId && project.category === mode);
  const first = projects.find((project) => project.category === mode)?.id ?? projects[0].id;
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
            <button className="brand-mark cursor-target" onClick={() => changeMode("Work")}>HSIN</button>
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
          <div className="status-bar"><span>HSIN / {view.mode.toUpperCase()}</span><span>{view.detail ? "案例档案" : labels[view.mode]}</span></div>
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
        <div className="contact-row"><span>署名</span><strong>HSIN</strong></div>
        <div className="contact-row"><button className="contact-copy cursor-target" onClick={() => copy("zxi8861@gmail.com")}><span>EMAIL</span><strong>zxi8861@gmail.com</strong><span>复制 →</span></button><a href="mailto:zxi8861@gmail.com" aria-label="写邮件">写邮件 ↗</a></div>
        <div className="contact-row"><button className="contact-copy cursor-target" onClick={() => copy("zxi8861-elliot")}><span>GITHUB</span><strong>zxi8861-elliot</strong><span>复制 →</span></button><a href="https://github.com/zxi8861-elliot" target="_blank" rel="noreferrer" aria-label="打开 GitHub">打开 ↗</a></div>
        <div className="contact-row"><span>手机号</span><strong>1•• •••• ••••</strong></div>
        <div className="contact-row"><span>微信号</span><strong>••••••••</strong></div>
      </div>
      {notice ? <div className="system-toast" role="status" aria-live="polite"><span aria-hidden="true">✓</span>{notice}</div> : null}
    </div>
  );
}
