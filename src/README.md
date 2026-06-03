# 源码拆分说明

- `src/app/` 存放 `app.js` 的拆分源码片段
- `src/engine/` 存放 `js/engine.js` 的拆分源码片段
- 浏览器仍然直接使用根目录下的 `app.js` 与 `js/engine.js`
- 修改完分片源码后，请运行下面的命令回生成入口文件

```powershell
node tools/build-split-bundles.mjs
```
