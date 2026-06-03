# 炉石杀（HearthStone Kill）

> 一个免构建的网页版「杀」模式对战台：把《三国杀》身份局的核心玩法整体移植，并用 **魔兽 / 炉石传说** 的英雄与卡牌重做主题。纯前端（原生 HTML/CSS/JavaScript），单机可由 AI 补满座位，联机基于 Firebase Realtime Database。

<p align="center">
  <code>原生 JS · 零依赖 · 免构建</code> ·
  <code>40 名英雄</code> ·
  <code>118 个技能</code> ·
  <code>152 张牌的牌堆</code>
</p>

> ⚠️ 这是一个非商业的 **同人 / 学习项目**。其中的角色、卡牌名称与设定取材自暴雪《炉石传说》《魔兽世界》，以及游卡《三国杀》，版权归各自所有者。

---

## ✨ 特性

- 🎴 **完整的「杀」式身份局**：摸牌 / 出牌 / 弃牌阶段、求桃濒死、击杀奖惩、身份胜负判定。
- ⚔️ **两套主题、一套引擎**：内置炉石阵营英雄（中立 / 天灾 / 联盟 / 古神 / 部落 / 军团）与经典三国武将两个牌池。
- 🧠 **单机 AI**：4–8 人局，空位由 AI 自动补满并独立决策。
- 🌐 **联机对战**：创建房间 / 房间号加入，基于 Firebase Realtime Database 实时同步。
- 📦 **零依赖、免构建**：用静态服务器打开即可运行，无需 npm / 打包工具。
- 📖 **内置图鉴**：全部英雄技能与卡牌说明见 [炉石杀-卡牌与技能图鉴.md](炉石杀-卡牌与技能图鉴.md)。

---

## 🚀 快速开始

项目是纯静态页面，**直接用任意静态服务器打开当前目录**即可（联机功能需要通过 http(s) 访问，不能用 `file://` 直接双击打开）。

```powershell
# 方式一：Python 自带的静态服务器
python -m http.server 8000

# 方式二：Node 的 serve（需先 npm i -g serve）
serve -l 8000
```

然后浏览器访问：

```text
http://127.0.0.1:8000
```

---

## 🎮 游戏模式

| 模式 | 说明 |
| --- | --- |
| **单人游戏** | 4–8 人身份局，空缺座位由 AI 接管。 |
| **多人游戏** | 创建房间生成房间号，其他玩家凭房间号加入；支持 4 人房与 5–8 人房。 |
| **规则页面** | 在游戏内查看身份配置、回合流程、牌池构成与英雄技能说明。 |

> 详细的英雄技能、基本牌 / 锦囊牌 / 武器 / 防具 / 特殊牌的逐项说明，请查阅
> 👉 **[炉石杀-卡牌与技能图鉴.md](炉石杀-卡牌与技能图鉴.md)**（由 `js/hearthstone-data.js` 的数据整理而成）。

---

## 🌐 联机配置（Firebase）

多人模式依赖 **Firebase Realtime Database**：

1. 仓库内已包含一份可用的 [firebase-config.js](firebase-config.js)（作者的免费 Firebase 项目）。
2. 如需换成你自己的项目，在 [Firebase 控制台](https://console.firebase.google.com/) 新建一个 Realtime Database 项目，把配置替换进 `firebase-config.js`。
3. 数据库规则需允许页面读写 `rooms/*` 路径（房间数据存放于此）。

> 💡 单机模式不依赖 Firebase，离线即可游玩。

---

## 📂 项目结构

页面入口 [index.html](index.html) 按以下顺序加载脚本（依赖关系即加载顺序）：

```text
炉石杀/
├── index.html                 # 页面入口
├── styles.css                 # 界面样式
├── firebase-config.js         # Firebase Realtime Database 配置
├── app.js                     # 应用状态、房间流程、页面渲染与交互（构建产物）
├── js/
│   ├── hearthstone-data.js        # 炉石英雄与卡牌数据（图鉴的数据源）
│   ├── hearthstone-boss-engine.js # 炉石英雄技能的引擎补丁
│   ├── data.js                    # 常量、牌池、三国武将池、通用工具函数
│   ├── hearthstone-boss-ui-rules.js   # 炉石技能的规则/可发动判定
│   ├── hearthstone-boss-ui-status.js  # 炉石座位状态行展示
│   ├── engine.js                  # 核心规则引擎与结算流程（构建产物）
│   ├── hearthstone-boss-ai.js     # 炉石英雄的 AI 决策
│   └── ai.js                      # 通用单机 AI 决策逻辑
├── src/                       # 拆分后的源码片段（见下方「开发」）
│   ├── app/                   # 对应 app.js 的分片
│   └── engine/                # 对应 js/engine.js 的分片
├── tools/
│   └── build-split-bundles.mjs    # 把 src/ 分片合成 app.js 与 js/engine.js
└── 炉石杀-卡牌与技能图鉴.md    # 英雄技能与卡牌图鉴
```

---

## 🛠️ 开发

`app.js` 与 `js/engine.js` 这两个较大的文件是**构建产物**：源码被拆分到 `src/app/` 和 `src/engine/` 下的分片中，便于分块维护。浏览器运行时仍直接使用根目录的成品文件。

修改 `src/` 下的分片后，运行下面的命令重新生成入口文件：

```powershell
node tools/build-split-bundles.mjs
```

> 其余文件（`js/hearthstone-*.js`、`js/data.js`、`js/ai.js` 等）可直接编辑，无需构建。

---

## 📜 牌堆速览

基础牌堆共 **152** 张：

| 大类 | 数量 |
| --- | :---: |
| 基本牌（杀 / 闪 / 桃 / 酒） | 85 |
| 锦囊牌（普通 / 延时 / 反应） | 47 |
| 装备牌（武器 12 + 防具 8） | 20 |

此外，部分英雄技能会引入特殊牌（如克苏恩的「破碎」部件、艾萨拉的「沉落宝藏」）。完整清单见 [图鉴](炉石杀-卡牌与技能图鉴.md)。

---

## 📄 许可与免责声明

本项目为个人学习与同人创作用途，**不用于商业目的**。相关角色、卡牌、技能与美术概念的版权归
《炉石传说》《魔兽世界》（Blizzard Entertainment）及《三国杀》（游卡桌游）等原作者所有。
如有侵权请联系删除。
