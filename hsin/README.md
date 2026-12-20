# Hsin 独立站

两个版本共用同一个 GitHub Pages 站点。旧站保留在根路径 `/`，发布目录为 `docs/`，原版归档标签为 `portfolio-original-a3fad52`。新站位于 `/hsin/`，源码在 `hsin/`，发布目录为 `docs/hsin/`。

## 本地开发

在 `hsin/` 目录执行 `npm ci` 安装依赖。运行 `npm run dev` 启动开发服务器，运行 `npm run build` 默认输出到 `dist/`。

## 构建新站发布文件

在 `hsin/` 目录依次执行以下命令。

```sh
npm ci
npm run build -- --base /hsin/ --outDir ../docs/hsin --emptyOutDir
```

该构建命令只清空新站输出目录 `docs/hsin/`。不要删除整个 `docs/` 目录，也不要提交任何隐私信息或本地运行文件。
