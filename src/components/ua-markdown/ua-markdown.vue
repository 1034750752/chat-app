<!-- uniapp vue3 markdown解析 -->
<template>
    <view class="ua__markdown"
        ><rich-text
            space="nbsp"
            :nodes="renderedNodes"
            @itemclick="handleItemClick"
        ></rich-text
    ></view>
</template>

<script setup>
import { ref, computed, watch } from "vue"
import MarkdownIt from "./lib/markdown-it.min.js"
import hljs from "./lib/highlight/uni-highlight.min.js"
import "./lib/highlight/atom-one-dark.css"
import parseHtml from "./lib/html-parser.js"

const props = defineProps({
    // 流式输入的原始文本（逐步追加）
    source: String,
    showLine: { type: [Boolean, String], default: true },
})

// 内部状态
const fullRawText = ref("")
const copyCodeData = ref([])

// markdown 实例（带 highlight）
const markdown = new MarkdownIt({
    html: true,
    highlight: function (str, lang) {
        let preCode = ""
        try {
            preCode = hljs.highlightAuto(str).value
        } catch (err) {
            preCode = markdown.utils.escapeHtml(str)
        }
        const lines = preCode.split(/\n/).slice(0, -1)
        let html = lines
            .map((item, index) => {
                if (item == "") return ""
                return (
                    '<li><span class="line-num" data-line="' +
                    (index + 1) +
                    '"></span>' +
                    item +
                    "</li>"
                )
            })
            .join("")
        if (props.showLine) {
            html = '<ol style="padding: 0px 30px;">' + html + "</ol>"
        } else {
            html =
                '<ol style="padding: 0px 7px;list-style:none;">' +
                html +
                "</ol>"
        }
        copyCodeData.value.push(str)
        let htmlCode = `<div class="markdown-wrap">`
        // #ifndef MP-WEIXIN
        htmlCode += `<div style="color: #aaa;text-align: right;font-size: 12px;padding:8px;">`
        htmlCode += `${lang}<a class="copy-btn" code-data-index="${
            copyCodeData.value.length - 1
        }" style="margin-left: 8px;">复制代码</a>`
        htmlCode += `</div>`
        // #endif
        htmlCode += `<pre class="hljs" style="padding:10px 8px 0;margin-bottom:5px;overflow: auto;display: block;border-radius: 5px;"><code>${html}</code></pre>`
        htmlCode += "</div>"
        return htmlCode
    },
})

// 判断是否在代码块中
function isInCodeBlock(text) {
    const count = (text.match(/```/g) || []).length
    return count % 2 === 1
}

// 尝试找到最后一个安全的截断点（避免在代码块/表格中间截断）
function getSafeTruncatePoint(text) {
    if (isInCodeBlock(text)) {
        // 找到最后一个完整的 ``` 闭合位置
        const lastOpen = text.lastIndexOf("```")
        const beforeLastOpen = text.substring(0, lastOpen)
        const openCount = (beforeLastOpen.match(/```/g) || []).length
        if (openCount % 2 === 0) {
            // 这个 ``` 是闭合符
            return lastOpen + 3
        } else {
            // 还没闭合，不能截断
            return -1
        }
    }

    // 表格处理：简单策略——确保不在 | 行中间截断
    // 更健壮做法可按行分割，但此处为性能简化
    // 如果最后一行是表格行（以 | 开头），且不是分隔行，则暂不截断
    const lines = text.split("\n")
    if (lines.length > 0) {
        const lastLine = lines[lines.length - 1].trim()
        if (lastLine.startsWith("|") && !lastLine.includes("---")) {
            // 可能是未完成的表格行，不截断
            return -1
        }
    }

    // 默认：整个文本都可渲染
    return text.length
}

// 将 HTML 字符串转为 rich-text nodes（兼容小程序）
function htmlToRichTextNodes(htmlString) {
    // #ifndef APP-NVUE
    // 在非 nvue 下，uni-app 支持直接传 html 字符串（但官方推荐用数组）
    // 但为了安全，我们仍尝试转为节点（可选）
    // 此处简化：直接返回字符串（uni 会自动 parse）
    return htmlString
    // #endif

    // #ifdef APP-NVUE
    return parseHtml(htmlString)
    // #endif
}

// 最终渲染的 nodes
const renderedNodes = computed(() => {
    const raw = props.source || ""
    let completed = ""
    let pending = ""

    // === 安全截断逻辑（同前）===
    const safeIndex = getSafeTruncatePoint(raw)
    if (safeIndex === -1) {
        completed = ""
        pending = raw
    } else {
        completed = raw.substring(0, safeIndex)
        pending = raw.substring(safeIndex)
    }

    const nodes = []

    // 1. 渲染 completed 部分（如果非空）
    if (completed.trim()) {
        let mdText = completed
            .replace(/<br\s*\/?>/gi, "\n")
            .replace(/&nbsp;/g, " ")
        if (mdText.split("```").length % 2) {
            if (!mdText.endsWith("\n")) mdText += "\n"
        }
        let htmlString = markdown.render(mdText)

        // 修复表格等
        htmlString = htmlString
            .replace(/<table/g, '<table class="table"')
            .replace(/<tr/g, '<tr class="tr"')
            .replace(/<th>/g, '<th class="th">')
            .replace(/<td/g, '<td class="td"')
            .replace(/<hr\s*\/?>/g, '<hr class="hr">')

        // 非 nvue 下，直接 push HTML 字符串（uni 会解析）
        // #ifndef APP-NVUE
        nodes.push(htmlString)
        // #endif

        // #ifdef APP-NVUE
        nodes.push(...parseHtml(htmlString))
        // #endif
    }

    // 2. pending 部分：作为纯文本节点（关键！）
    if (pending) {
        // 彻底转义，确保不会被解析为标签
        const safeText = pending
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;")

        // 以文本节点形式加入
        // #ifndef APP-NVUE
        // 在非 nvue，rich-text 接受字符串，但混合时需小心
        // 更安全：将 pending 也包裹在 <span> 中（但必须是完整标签）
        nodes.push(
            `<span style="white-space:pre-wrap;color:#888">${safeText}</span>`
        )
        // #endif

        // #ifdef APP-NVUE
        nodes.push({ type: "text", text: pending }) // nvue 中直接 text 节点
        // #endif
    }

    // #ifndef APP-NVUE
    // 合并所有 HTML 字符串片段
    return nodes.join("")
    // #endif

    // #ifdef APP-NVUE
    return nodes
    // #endif
})
// 复制代码逻辑（保持不变）
const handleItemClick = (e) => {
    let { attrs } = e.detail.node
    let { "code-data-index": codeDataIndex, class: className } = attrs || {}
    if (className === "copy-btn") {
        uni.setClipboardData({
            data: copyCodeData.value[codeDataIndex],
            showToast: false,
            success() {
                uni.showToast({ title: "复制成功", icon: "none" })
            },
        })
    }
}
</script>

<style lang="scss" scoped>
.ua__markdown {
    // font-size: 26px;
    line-height: 1.5;
    // word-break: break-all; /* 长单词/URL 自动换行 */
    max-width: 100%;
    padding: 20rpx 20rpx 0;
    // display: flex;
    white-space: pre-wrap;
    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        font-family: inherit;
        font-weight: 500;
        line-height: 1.1;
        color: inherit;
    }
    h1,
    h2,
    h3 {
        margin-top: 20px;
        margin-bottom: 10px;
    }
    h4,
    h5,
    h6 {
        margin-top: 10px;
        margin-bottom: 10px;
    }
    .h1,
    h1 {
        font-size: 36px;
    }
    .h2,
    h2 {
        font-size: 30px;
    }
    .h3,
    h3 {
        font-size: 24px;
    }
    .h4,
    h4 {
        font-size: 18px;
    }
    .h5,
    h5 {
        font-size: 14px;
    }
    .h6,
    h6 {
        font-size: 12px;
    }
    a {
        background-color: transparent;
        color: #2196f3;
        text-decoration: none;
    }
    hr,
    ::v-deep .hr {
        margin-top: 20px;
        margin-bottom: 20px;
        border: 0;
        border-top: 1px solid #e5e5e5;
    }
    img {
        max-width: 35%;
    }

    // p {
    //     // margin: 0 0 10px;
    //     align-self: flex-start; /* 垂直居中 */
    // }
    em {
        font-style: italic;
        font-weight: inherit;
    }
    ol,
    ul {
        margin-top: 0;
        margin-bottom: 10px;
        padding-left: 40px;
    }
    ol ol,
    ol ul,
    ul ol,
    ul ul {
        margin-bottom: 0;
    }
    ol ol,
    ul ol {
        list-style-type: lower-roman;
    }
    ol ol ol,
    ul ul ol {
        list-style-type: lower-alpha;
    }
    dl {
        margin-top: 0;
        margin-bottom: 20px;
    }
    dt {
        font-weight: 600;
    }
    dt,
    dd {
        line-height: 1.4;
    }
    .task-list-item {
        list-style-type: none;
    }
    .task-list-item input {
        margin: 0 0.2em 0.25em -1.6em;
        vertical-align: middle;
    }
    pre {
        position: relative;
        z-index: 11;
    }
    code,
    kbd,
    pre,
    samp {
        font-family: Menlo, Monaco, Consolas, "Courier New", monospace;
    }
    code:not(.hljs) {
        padding: 2px 4px;
        font-size: 90%;
        color: #c7254e;
        background-color: #ffe7ee;
        border-radius: 4px;
    }
    code:empty {
        display: none;
    }
    pre code.hljs {
        color: var(--vg__text-1);
        border-radius: 16px;
        background: var(--vg__bg-1);
        font-size: 12px;
    }
    .markdown-wrap {
        font-size: 12px;
        margin-bottom: 10px;
    }
    pre.code-block-wrapper {
        background: #2b2b2b;
        color: #f8f8f2;
        border-radius: 4px;
        overflow-x: auto;
        padding: 1em;
        position: relative;
    }
    pre.code-block-wrapper code {
        padding: auto;
        font-size: inherit;
        color: inherit;
        background-color: inherit;
        border-radius: 0;
    }
    .code-block-header__copy {
        font-size: 16px;
        margin-left: 5px;
    }
    abbr[data-original-title],
    abbr[title] {
        cursor: help;
        border-bottom: 1px dotted #777;
    }
    blockquote {
        padding: 10px 20px;
        margin: 0 0 20px;
        font-size: 17.5px;
        border-left: 5px solid #e5e5e5;
    }
    blockquote ol:last-child,
    blockquote p:last-child,
    blockquote ul:last-child {
        margin-bottom: 0;
    }
    blockquote .small,
    blockquote footer,
    blockquote small {
        display: block;
        font-size: 80%;
        line-height: 1.42857143;
        color: #777;
    }
    blockquote .small:before,
    blockquote footer:before,
    blockquote small:before {
        content: "\2014 \00A0";
    }
    .blockquote-reverse,
    blockquote.pull-right {
        padding-right: 15px;
        padding-left: 0;
        text-align: right;
        border-right: 5px solid #eee;
        border-left: 0;
    }
    .blockquote-reverse .small:before,
    .blockquote-reverse footer:before,
    .blockquote-reverse small:before,
    blockquote.pull-right .small:before,
    blockquote.pull-right footer:before,
    blockquote.pull-right small:before {
        content: "";
    }
    .blockquote-reverse .small:after,
    .blockquote-reverse footer:after,
    .blockquote-reverse small:after,
    blockquote.pull-right .small:after,
    blockquote.pull-right footer:after,
    blockquote.pull-right small:after {
        content: "\00A0 \2014";
    }
    .footnotes {
        -moz-column-count: 2;
        -webkit-column-count: 2;
        column-count: 2;
    }
    .footnotes-list {
        padding-left: 2em;
    }
    table,
    ::v-deep .table {
        border-spacing: 0;
        display: block;
        border-collapse: collapse;
        width: 100%;
        overflow: auto;
        margin-top: 0;
        margin-bottom: 16px;
        white-space: nowrap; /* 禁止换行，强制横向滚动 */
    }
    table tr,
    ::v-deep .table .tr {
        border-top: 1px solid #e5e5e5;
    }
    table th,
    table td,
    ::v-deep .table .th,
    ::v-deep .table .td {
        white-space: normal; /* 单元格内允许换行 */
        padding: 6px 13px;
        border: 1px solid #e5e5e5;
    }
    table th,
    ::v-deep .table .th {
        font-weight: 600;
        background-color: #eee;
    }
    .hljs[class*="language-"]:before {
        position: absolute;
        z-index: 3;
        top: 0.8em;
        right: 1em;
        font-size: 0.8em;
        color: #999;
    }
    .hljs[class~="language-js"]:before {
        content: "js";
    }
    .hljs[class~="language-ts"]:before {
        content: "ts";
    }
    .hljs[class~="language-html"]:before {
        content: "html";
    }
    .hljs[class~="language-md"]:before {
        content: "md";
    }
    .hljs[class~="language-vue"]:before {
        content: "vue";
    }
    .hljs[class~="language-css"]:before {
        content: "css";
    }
    .hljs[class~="language-sass"]:before {
        content: "sass";
    }
    .hljs[class~="language-scss"]:before {
        content: "scss";
    }
    .hljs[class~="language-less"]:before {
        content: "less";
    }
    .hljs[class~="language-stylus"]:before {
        content: "stylus";
    }
    .hljs[class~="language-go"]:before {
        content: "go";
    }
    .hljs[class~="language-java"]:before {
        content: "java";
    }
    .hljs[class~="language-c"]:before {
        content: "c";
    }
    .hljs[class~="language-sh"]:before {
        content: "sh";
    }
    .hljs[class~="language-yaml"]:before {
        content: "yaml";
    }
    .hljs[class~="language-py"]:before {
        content: "py";
    }
    .hljs[class~="language-docker"]:before {
        content: "docker";
    }
    .hljs[class~="language-dockerfile"]:before {
        content: "dockerfile";
    }
    .hljs[class~="language-makefile"]:before {
        content: "makefile";
    }
    .hljs[class~="language-javascript"]:before {
        content: "js";
    }
    .hljs[class~="language-typescript"]:before {
        content: "ts";
    }
    .hljs[class~="language-markup"]:before {
        content: "html";
    }
    .hljs[class~="language-markdown"]:before {
        content: "md";
    }
    .hljs[class~="language-json"]:before {
        content: "json";
    }
    .hljs[class~="language-ruby"]:before {
        content: "rb";
    }
    .hljs[class~="language-python"]:before {
        content: "py";
    }
    .hljs[class~="language-bash"]:before {
        content: "sh";
    }
    .hljs[class~="language-php"]:before {
        content: "php";
    }
}
</style>
