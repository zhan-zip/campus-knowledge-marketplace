const image = id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=880&q=82`

export const catalog = [
  { title: '数据结构 · 期末高分导图', category: 'study-notes', description: '一份花了两个学期不断补充的数据结构学习路线。覆盖线性表、树、图、查找与排序，配套清晰的复杂度分析、手绘流程和期末速记卡。不是从教材复制，欢迎拿来对照复习。', price: 12, cover: image('photo-1456513080510-7bf3a84b82f8'), condition: '42 页 · 可打印' },
  { title: '四级听力 30 天跟练手册', category: 'exam-prep', description: '每天 20 分钟的一套可执行听力练习路径，包含真题精听模板、常见连读弱读总结和错题复盘页。整理自三次备考经验，适合基础薄弱、想稳步提升的同学。', price: 8, cover: image('photo-1476275466078-4007374efbbe'), condition: 'PDF · 附原音频索引' },
  { title: '把复杂想法画出来：图解读书笔记', category: 'ebooks', description: '从视觉化阅读到知识卡片归档的实践笔记。用完整的案例讲清如何拆解一章内容、建立知识关联，以及设计一套长期能坚持的阅读系统。', price: 18, cover: image('photo-1519682337058-a94d519337bc'), condition: '数字版 · 全彩 96 页' },
  { title: 'Python 数据分析 · 第一周上手包', category: 'skills', description: '从一个真实小项目开始，逐步熟悉 pandas、缺失值处理、分组统计和基础可视化。内容包含运行 notebook、参考数据和每一段代码的思路说明。', price: 15, cover: image('photo-1515879218367-8466d910aaa4'), condition: '实践包 · 6 个 notebook' },
  { title: '建筑速写：校园里的光与影', category: 'creative', description: '一份给初学速写同学的小课，选取了图书馆、连廊和旧教学楼三个场景。附构图草图、透视辅助线与分步示例，练习从观察开始，而不是直接临摹。', price: 20, cover: image('photo-1500530855697-b586d89ba3ee'), condition: '电子讲义 · 24 张图' },
  { title: '考研英语长难句：每日五句', category: 'exam-prep', description: '按结构分类拆解考研英语阅读中的真实长难句。每句都有主干分析、词组辨析、自然译文与可以重复使用的笔记模板，适合每天精读一小段。', price: 9, cover: image('photo-1481627834876-b7833e8f5570'), condition: '38 页 · 近十年真题' },
  { title: '微积分下册 · 重点题型整理', category: 'study-notes', description: '将期末常考的多元积分、级数与微分方程整理为题型清单。每个题型都有起手判断、容易忽略的条件和完整推导，适合考前查漏补缺。', price: 14, cover: image('photo-1635070041078-e363dbe005cb'), condition: '原创整理 · 68 页' },
  { title: '让论文版式更清爽的 InDesign 模板', category: 'creative', description: '一个为课程研究报告准备的编辑模板，含封面、目录、正文与图表页。保留清楚的网格和可访问的文字层级，附字体替换说明和使用小贴士。', price: 16, cover: image('photo-1455390582262-044cdead277a'), condition: '源文件 · 附版式说明' },
  { title: '从零开始，读懂统计学', category: 'ebooks', description: '为没有数学基础的同学写的统计学图解手册，用校园调查与生活问题解释抽样、显著性和回归。每个概念都从一个问题出发，循序渐进。', price: 22, cover: image('photo-1509228627152-72ae9ae6848d'), condition: '图解版 · 112 页' },
  { title: '摄影后期配色工作流', category: 'skills', description: '记录我三年来整理街拍与毕业作品的一套 Lightroom 工作流，重点讲如何建立轻量级预设、管理色彩和交接文件。包含 before/after 和练习用原片。', price: 24, cover: image('photo-1500534314209-a25ddb2bd429'), condition: '附练习素材 · 4 组色卡' },
]
