# 一、项目概述

由 vue3 + uniapp 实现的一个简单的 ai 聊天系统前端

## 快速开始

运行项目

```bash
# 你的端口和主机地址（ip地址） 默认会重启
npm run dev:h5
```

> 或者将项目放入 hbuilderx 中运行

### 安装依赖

依赖在`package.json` 中，使用以下命令安装

```bash
npm install uview-plus # 例 安装 uview-plus 依赖
```

> 需要注意有的依赖版本不要太高，如果运行时出错请在 `package.json` 中的 依赖版本进行比对，然后用指定版本的方法安装
> 建议使用 `npm install` 安装依赖，不要使用 `yarn install` 安装依赖，因为 `yarn` 安装的依赖版本会有差异，导致运行时出错。
> 其他依赖请参考 `package.json` 中的 `dependencies` 字段
> `package.json` 中的 `devDependencies` 字段 为开发依赖，不建议安装，如果想装加上 请加上 >`--save-dev` 参数或 `-D`

#### 配置环境

- npm 版本：10.9.3
- node 版本：22.20.0
- vue 版本：3.5.22
- uview-plus 版本：3.6.1
- uniapp 版本：3.0.0-4070620250821001

> 具体查看 `package.json` 中的 `dependencies` 字段
