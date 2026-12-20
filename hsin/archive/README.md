# HSIN 公司项目归档

`companyProjects.ts` 按原展示顺序保留 5 项公司作品。新版未导入该文件，`archive/public/` 保留素材的原相对路径。只发布构建产物，避免公开归档目录。

恢复时将 `archive/public/` 内的文件按原路径复制回 `hsin/public/`，遇到同名文件先核对。将 `companyProjects` 中的对象按序放回 `src/pages/HomePage.tsx` 的 `projectData` 开头，移除仅限 `personal` 的筛选。核对首页、目录和详情均为 16 项，并检查图库与演示页。
