<template>
    <view class="chat-container">
        <view class="navbar-container">
            <up-navbar
                leftIcon=""
                title="ChatAI"
                bgColor="#f5f5f5"
                :fixed="false"
            >
                <template #left>
                    <view class="dropdown-container">
                        <up-dropdown
                            ref="uDropdownRef"
                            @open="open"
                            @close="close"
                            border-radius="10rpx"
                            background="#1f1f1f"
                        >
                            <up-dropdown-item
                                v-model="model"
                                title="模型"
                                :options="options1"
                                @change="change"
                            >
                            </up-dropdown-item>
                        </up-dropdown>
                    </view>
                </template>
                <template #right>
                    <span
                        v-if="!userStore.isLogin"
                        class="login-btn"
                        @tap="toLogin"
                        >登录</span
                    >
                    <span v-else class="userinfo-btn" @tap="userbtn">{{
                        userStore.email || ""
                    }}</span>
                </template>
            </up-navbar>
        </view>
        <!-- 消息窗口 -->
        <view class="message_container">
            <view
                v-for="(item, index) in messages"
                :key="index"
                :id="'msg' + index"
                class="message"
                style="user-select: text"
                :class="{
                    'first-message': index === 0,
                }"
            >
                <view v-if="item.role === 'user'" class="user-message">
                    <text selectable="true">{{ item.text }}</text>
                </view>
                <view
                    v-else
                    class="bot-message"
                    :class="{ 'last-message': index === messages.length - 1 }"
                >
                    <up-loading-icon
                        mode="semicircle"
                        :show="item.loading && index === messages.length - 1"
                        class="loading-icon"
                    ></up-loading-icon>

                    <ua-markdown
                        :source="item.text || (item.loading ? '思考中...' : '')"
                    />
                </view>
            </view>
        </view>

        <!-- 聊天页面 -->

        <view class="content">
            <view class="text-area">
                <up-textarea
                    v-model="msg.text"
                    placeholder="请输入内容"
                    class="textarea"
                    :height="20"
                    :auto-height="true"
                    @focus="onInputFocus"
                >
                </up-textarea>
            </view>
            <up-button
                type="primary"
                @click="sendMessage"
                :disabled="sub_flag"
                class="send-btn"
                >发送</up-button
            >
        </view>
    </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue"
import { nextTick } from "vue"
import { useUserStore, useMessageStore } from "@/stores/index.js"
import { BASE_URL } from "@/utils/request.js"

const userStore = useUserStore()
const messageStore = useMessageStore()
const messages = ref([])
const ws = ref(null)
const pendingMessage = ref(null) // 待发送的消息
const msg = ref({
    text: "",
})
const model = ref("qwen3-max")
// 防抖定时器
let focusScrollTimer = null
const uDropdownRef = ref(null) // 选择模型下拉菜单
const options1 = ref([
    {
        label: "Qwen3-Max",
        value: "qwen3-max",
    },
    {
        label: "豆包",
        value: "doubao",
    },
])

// 选择模型下拉菜单展开/关闭时的 高亮
const open = (index) => {
    // 展开某个下来菜单时，先关闭原来的其他菜单的高亮
    // 同时内部会自动给当前展开项进行高亮
    uDropdownRef.value.highlight(index)
}

const close = (index) => {
    // 关闭的时候，给当前项加上高亮
    // 当然，您也可以通过监听dropdown-item的@change事件进行处理
    uDropdownRef.value.highlight(index)
}
const change = () => {
    console.log(model.value)
    // 切换模型时重置会话
    messages.value = []

    // session_id 重置为 new 告诉后端要新建会话
    // 下次发送时会自动创建新会话
    messageStore.setSessionId(null)
}
// 添加 AI 正在回复的状态
const isAiResponding = ref(false)

const sub_flag = computed(() => {
    return msg.value.text.trim() === "" || isAiResponding.value
})

const userbtn = () => {
    uni.showActionSheet({
        itemList: ["退出登录"],
        success: function (res) {
            if (res.tapIndex === 0) {
                logout()
            }
        },
    })
}
const logout = async () => {
    try {
        const res = await uni.request({
            url: BASE_URL + "/auth/user/logout",
            method: "POST",
            header: {
                Authorization: `Bearer ${userStore.access_token}`,
                "Content-Type": "application/json",
            },
            data: {
                user_id: userStore.user_id,
                refresh_token: userStore.refresh_token || "",
            },
        })
        if (res.statusCode === 200) {
            userStore.logout()
            messageStore.clear()
            uni.redirectTo({ url: "/pages/user/login" })
        }
        if (res.statusCode === 401) {
            uni.$u.toast("登录过期，请重新登录")
            userStore.logout()
            messageStore.clear()
            uni.redirectTo({ url: "/pages/user/login" })
        }
    } catch (error) {
        console.error("退出登录失败", error)
    }
}
// 加载历史记录
async function loadHistory() {
    if (!userStore.user_id) {
        return
    }
    try {
        const res = await uni.request({
            url: BASE_URL + `/history/${userStore.user_id}`,
            header: {
                Authorization: `Bearer ${userStore.access_token}`,
                "Content-Type": "application/json",
            },
            method: "GET",
        })
        // 转换为前端格式 { text ,role }
        if (res.statusCode === 200) {
            if (res.data.length === 0) {
                return
            }
            messages.value = res.data.map((msg) => ({
                text: msg.content,
                role: msg.role === "user" ? "user" : "assistant",
                user_id: userStore.user_id,
                loading: false,
            }))
            // 有数据区数据 id 存储到状态管理
            messageStore.setSessionId(res.data[0].session_id)

            scrollToBottom()
        }
    } catch (error) {
        console.error("加载历史失败", error)
        // 失败也不影响，继续空聊天
    }
}

const toLogin = () => {
    uni.navigateTo({ url: "/pages/user/login" })
}
// 处理服务器的消息
function handleMessage(dataStr) {
    try {
        const data = JSON.parse(dataStr)
        if (data.error) {
            throw new Error(data.error)
        }
        if (data.type === "session_created") {
            messageStore.sessionId = data.session_id
            console.log("新会话创建", messageStore.sessionId)
        }

        if (data.done) {
            // 输出完毕 移除 loading 停止输出
            const last = messages.value[messages.value.length - 1]
            if (last && last.role === "assistant") {
                last.loading = false
            }
            isAiResponding.value = false // AI 回复完成，允许发送
            //  新增：H5 端用完即关
            if (typeof WebSocket !== "undefined" && ws.value) {
                ws.value.close()
                ws.value = null
            }
            return
        }

        // 在多次异步事件回调中，每次获取最后的 messages 数组 最后一位 修改 text 累加文本

        // 安全处理文本
        const safeText =
            typeof data.text === "string" ? data.text : String(data.text || "")

        const lastMsg = messages.value[messages.value.length - 1] // 最后一条消息 是对象引用

        if (lastMsg && lastMsg.role === "assistant") {
            if (lastMsg.text.length > 0) lastMsg.loading = false // 对象中的 loading 控制加载状态，只有当文本不为空时才关闭加载状态
            lastMsg.text += safeText // 累加文本 修改了message 中的 text
        } else {
            messages.value.push({
                text: safeText,
                role: "assistant",
                loading: true,
            })
        }
        scrollToBottom()
    } catch (err) {
        isAiResponding.value = false // 出错时也重置状态
        console.error("处理消息错误", err)
        scrollToBottom()
    }
}

// 使用 WebSocket 连接
function connectWebSocket() {
    // 关闭旧连接
    if (ws.value) {
        try {
            ws.value.close?.()
        } catch (e) {}
        ws.value = null
    }

    const url = `ws://192.168.31.108:8000/ws?token=${encodeURIComponent(
        userStore.access_token
    )}`
    if (typeof WebSocket !== "undefined") {
        if (!ws.value) {
            ws.value = new WebSocket(url)
        }

        ws.value.onopen = () => {
            console.log("H5 WebSocket 连接成功")
            if (pendingMessage.value) {
                ws.value.send(pendingMessage.value)
                pendingMessage.value = null
            }
        }
        ws.value.onmessage = (e) => handleMessage(e.data)
        // e.data 是字符串 从服务器接收
        ws.value.onerror = (err) => console.log("H5 WebSocket 连接错误 😢", err)
    } else if (uni.connectSocket) {
        // 小程序
        ws.value = uni.connectSocket({
            url: url,
            complete: () => {},
        })
        ws.value.onOpen(() => {
            console.log("小程序 WebSocket 连接成功")
            if (pendingMessage.value) {
                ws.value.send({ data: pendingMessage.value })
                pendingMessage.value = null
            }
        })
        ws.value.onMessage((e) => handleMessage(e.data))
        ws.value.onError((err) => {
            ws.value = null
            console.log("小程序 WebSocket 连接错误 😢", err)
        })
    } else {
        console.log("当前平台不支持 WebSocket ")
        ws.value = null
    }
}
// 按钮事件
function sendMessage() {
    if (sub_flag.value) return

    const userText = msg.value.text.trim()
    msg.value.text = ""
    // 点击按钮后

    messages.value.push({ text: userText, role: "user" })
    // 添加 AI 占位符
    messages.value.push({
        text: "",
        role: "assistant",
        loading: true,
    })
    scrollToBottom()

    // 设置 AI 正在回复状态
    isAiResponding.value = true // ← 添加这行
    connectWebSocket() // 确保 ws 是新的有效连接

    // 发送消息
    const msg_jsonstr = JSON.stringify({
        text: userText,
        user_id: userStore.user_id, // 包含用户ID
        session_id: messageStore.session_id || "new", // 包含会话ID
        model: model.value, // 包含模型
    })

    // 存入 pending，不立即发送
    pendingMessage.value = msg_jsonstr
    connectWebSocket() // 新建连接，onopen 时会自动发
}
// 滑动到底部
function scrollToBottom() {
    if (messages.value.length === 0) return

    nextTick(() => {
        // 直接滚动到页面最底部（无视消息高度）
        uni.pageScrollTo({
            scrollTop: 999999, // 极大值 = 滚到底
            duration: 100, // 平滑动画
        })
    })
}

const onInputFocus = () => {
    // 清除之前的定时器
    if (focusScrollTimer) clearTimeout(focusScrollTimer)
    focusScrollTimer = setTimeout(() => {
        // 再延迟一次，确保键盘完全弹出
        setTimeout(() => {
            uni.pageScrollTo({
                scrollTop: 999999,
                duration: 100,
            })
        }, 100)
    }, 100)
}

// 页面加载完成后滚动到底部
onMounted(() => {
    connectWebSocket()
    setTimeout(() => {
        loadHistory()
    }, 300) // 确保数据加载完成
    messageStore.setModel("qwen3-max")
})
// 页面卸载
onUnmounted(() => {
    ws.value?.close?.() // ws 存在且ws.close 方法存在时调用
    ws.value = null
    if (focusScrollTimer) clearTimeout(focusScrollTimer)
})
</script>

<style lang="scss" scoped>
.chat-container {
    display: flex;
    flex-direction: column; // 垂直方向布局
    background-color: #f5f5f5;
    min-height: 100vh;
    padding-top: 170rpx; // 导航栏高度 + 10rpx 间距
    // 导航栏容器
    .navbar-container {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 99999;
    }
}
.text-area {
    margin-right: 20rpx;
}
.textarea {
    border: 1rpx solid #c8c7cc;
    left: 0;
    width: 500rpx;
}
// 消息窗口样式
.message_container {
    flex: 1;
    padding: 0 20rpx 120rpx 20rpx; /* 底部 padding 为 170rpx，用于输入框 */
    background-color: #e5e5ea;
    box-sizing: border-box;
    font-size: 26rpx;
}
.first-message {
    margin-top: 20rpx;
}
.last-message {
    margin-bottom: 20rpx;
}
.message {
    display: flex;
    margin-bottom: 20rpx;
}

.user-message,
.bot-message {
    border-radius: 20rpx;
    width: content-fit; /* 宽度自适应内容 */
    white-space: pre-wrap;
    max-width: 100%;
}

.user-message {
    background-color: #007aff;
    color: #fff;
    margin-left: auto; /* 靠右 */
    text-align: right;
    // word-break: break-all; /* 长单词/URL 自动换行 */
    padding: 20rpx 15rpx;
}
.bot-message {
    /* 真正的bot消息样式在组件 ua-markdown 中 */
    align-items: center;
    color: #000;
    background-color: #fff;
    display: flex;
    justify-content: center;
}
// 底部输入框样式
.content {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100rpx;
    bottom: 0;
    background-color: #f5f5f5;
    width: 100%;
    padding: 20rpx 35rpx 30rpx;
    position: fixed; /* 输入框固定在底部 */
}

.loading-icon {
    margin: 10rpx;
    size: 30rpx;
}
.login-btn {
    color: #000;
    font-size: 30rpx;
    margin-right: 200rpx;
}
.userinfo-btn {
    color: #c7b833;
    max-width: 200rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 30rpx;
}
</style>
<style lang="scss">
.dropdown-container {
    top: 5%;
    left: 0;
    z-index: 99999;
    .u-dropdown__content {
        width: 400rpx !important;
    }
    .u-dropdown__content__mask {
        background: none !important;
    }
    .u-cell {
        background-color: #e4980c28;
    }
}
</style>
