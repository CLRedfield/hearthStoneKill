# 三国杀标准版

一个免构建的网页版三国杀标准身份局，支持：

- 单人游戏：4-8 人，AI 补满座位
- 多人游戏：创房联机、房间号加入、4 人房与 5-8 人房
- 规则页面：身份配置、回合流程、牌池、武将技能

## 运行方式

直接用静态服务器打开当前目录即可，例如：

```powershell
python -m http.server 8000
```

然后访问：

```text
http://127.0.0.1:8000
```

## 文件说明

- `index.html`：页面入口
- `styles.css`：界面样式
- `firebase-config.js`：Firebase Realtime Database 配置
- `js/data.js`：常量、牌池、武将池、通用工具函数
- `js/engine.js`：核心规则引擎与结算流程
- `js/ai.js`：单机 AI 决策逻辑
- `app.js`：应用状态、联机房间流程、页面渲染与交互

## 联机说明

- 多人模式依赖 Firebase Realtime Database。
- 当前目录里已经保留了一个 `firebase-config.js` 配置文件。
- 如果你要换成自己的 Firebase 项目，只需要替换 `firebase-config.js` 里的配置。
- 数据库规则需要允许当前页面访问 `rooms/*` 路径。

## 当前实现范围

- 核心身份局流程
- 求桃、击杀奖惩、胜负判定
- 经典基础牌与锦囊牌
- 20+ 名经典标准武将的网页版技能实现

技能与结算以页面内显示说明为准。
