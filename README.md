# Shaco Forge 0.1

Shaco Forge 是基于固定 DeepSeek Harness RC3 的 Windows 桌面工作区。上游基线为 `dsh-v0.2.2-rc.3`，Git 提交 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`。Shaco 产品显示版本为 `0.1`，Windows 技术版本为 `0.1.0`，Harness Runtime 仍为 `0.2.2-rc.3`。

## 源码结构

新增或修改自有业务插件、主题插件时，先阅读并遵守[插件开发规范 V1.0](docs/02-architecture/SHACO-FORGE-PLUGIN-DEVELOPMENT-SPEC-V1.0.md)。

- `apps/desktop/patches/` 保存对固定 RC3 的 Windows Desktop Shell、Workspace 和装配差异。
- `bundles/shaco-v2-light-pixel-ui/` 提供轻像素外观。`bundles/shaco-automation/` 提供自动化任务，独立启用时使用 RC3 默认主题。两者通过 RC3 的 Bundle 和 Client 接口加载。
- 上游 Harness 本体和完整 Runtime 由构建者从其原始来源准备。

## 本地构建顺序

启动本机产品或复用现有环境重新打包，请见 [Windows 桌面版启动与打包](docs/06-testing-acceptance/V20-WINDOWS-DESKTOP-START-AND-PACKAGE.md)。

1. 取得准确的上游提交，在独立源码目录中准备固定 RC3。使用 Node 24.15.0、pnpm 11.28.5、VS 2022 C++ Build Tools 和 Windows SDK。
2. 从补丁清单顶端按顺序执行 `git apply --check` 和 `git apply`。旧内置品牌补丁须先于轻像素风内置补丁。正式身份补丁使用最新的 0.1 差异。 [补丁顺序与固定输入](apps/desktop/patches/README.md)
3. 插件源码在其目录使用 `pnpm install --frozen-lockfile` 和 `pnpm run build` 构建。Desktop 需要补丁清单所列的 Logo 文件和固定插件归档。源码范围的构建者须自行准备有权使用的资产并核对路径与哈希，仓库源码本身不提供可替代这些输入的二进制包。
4. 在已应用补丁的 RC3 树中按根锁准备 workspace 依赖。将 `apps/desktop/.env.windows.example` 复制为本机的 `.env.windows`，保留 `DSH_DESKTOP_APP_ID=com.shacoforge.desktop`，再从 RC3 树根执行 `pnpm run package:desktop:win:x64:unsigned`。如只需要目录构建，增加 `--dir`。

当前交付仅涉及源码，不提供官方安装包或自动更新。不要将本机环境文件、依赖、构建输出或测试回执加入源码仓。

## 许可

固定 RC3 的上游版权与 MIT 原文保存在 [上游许可](LICENSE-DeepSeek-Harness.txt)。该文件用于保留上游声明。Shaco 自有源码及素材的许可适用范围以各自的明确声明为准。
