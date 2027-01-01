# LifeCost 生活成本

[English](README.md) · [验收报告与截图](docs/foundation-acceptance.md) · [剩余计划](TODO.md)

当前为基础设计预览。可体验每月或每季度自动计费的周期支出样板、语言、主题和 JSON 备份。概览、物品、统计暂为占位页。不会自动写入示例数据。

## 体验流程
1. 使用 Node 24，依次运行 `npm ci` 和 `npm run dev`。访问终端给出的 `/LifeCost/` 地址，在其后追加 `gallery.html` 即可进入开发用控件展示室。生产构建与离线缓存均不含展示室。
2. 选择“新增支出”，填写虚构名称和分类，输入 CNY 10800，选择“每季度”，在日历中选择计费起始日并确认。预览应为折合每月 3,600.00 元、每年 43,200.00 元、每日 118.36 元。按一年 365 天折算，按币种单独汇总，显示时才舍入。计划应付不会自动记为已付款。
3. 保存并刷新，用铅笔按钮修改。试试取消日期选择、关闭未保存的表单、在设置中切换语言和主题。导出 JSON 后可导入预览，冲突时禁止合并。全部替换需二次确认，会覆盖本地所有记录。
4. 离线体验请运行 `npm run build` 和 `npm run preview`。开发和预览地址的存储相互独立。首次联网加载后，等设置显示“可离线使用”再断网。可在设置中检查更新并主动刷新。安装能力取决于设备与浏览器，关闭应用后无法保证提醒。

## 数据与隐私
无需账户，无遥测、联网同步和外部运行时资源。业务数据在当前浏览器的 IndexedDB 中，偏好使用 localStorage。同源站点共享浏览器安全边界。清除站点数据、无痕会话结束、设备丢失或存储回收都可能造成数据丢失。JSON 备份是明文，请单独妥善保存并验证可恢复性。

## 开发与发布
参阅 [AGENTS](AGENTS.md)、[架构](docs/architecture.md)和[测试策略](docs/testing-strategy.md)。推送至 main 默认执行快速验证（仅修改根目录 Markdown、`docs/**` 或根目录 `LICENSE` 时跳过），检查通过后自动部署 dist 至 GitHub Pages。Pull Request 只验证、不发布。需要完整验证时，在 main 手动运行 **LifeCost Checks and Publish** 并启用 `full_validation`，部署前执行 Chromium 和 WebKit 完整回归。发布后比对线上文件与发布产物。 [线上预览](https://everyday-kit.github.io/LifeCost/) 仅用于基础设计验收，后续业务开发仍须负责人批准。
