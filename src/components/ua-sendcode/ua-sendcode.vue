<template>
    <view class="wrap">
        <button class="send-code" @tap="getCode" :disabled="show">
            {{ tips }}
        </button>
    </view>
</template>

<script setup>
import { ref } from "vue"
import { BASE_URL } from "@/utils/request"
// 定义 emit
const emit = defineEmits(["token-generated"])
const props = defineProps({
    email: {
        type: String,
        default: "",
    },
})
console.log(props.email)
const second = ref(60) // 定义验证码倒计时
const show = ref(false) // 定义验证码倒计时是否显示
const tips = ref("发送验证码")
const tempToken = ref("")
let interval = null
const end = () => {
    clearInterval(interval)
    second.value = 60
    show.value = false
    tips.value = "发送验证码"
}
const getCode = async () => {
    if (!props.email) return
    if (show.value) return
    show.value = true
    start()
    sendcode(props.email)
    tips.value = `${second.value}秒后重新发送`
}
// 发送验证码
const sendcode = async () => {
    // 禁用按钮防止重复点击
    // 发送 POST 请求
    try {
        // 1. 开始发送
        uni.showLoading({ title: "发送中..." })

        const res = await uni.request({
            url: `${BASE_URL}/auth/email/send-code`,
            method: "POST",
            header: { "Content-Type": "application/json" },
            data: { email: props.email },
        })
        uni.hideLoading() // 隐藏加载提示

        // 2. 跳转到验证码页面 成功后跳转验证码页面 发送验证码后的响应处理
        if (res.statusCode === 200) {
            // 关键：把 token 发送给父组件
            tempToken.value = res.data.temp_token
            emit("token-generated", tempToken.value)
            // 3. 跳转成功后提示（可选）
            uni.showToast({
                title: "已发送",
                icon: "none",
            })
            return
        }

        // 4. 网络层错误
        if (!res) {
            uni.showToast({ title: "网络请求失败", icon: "none" })
            return
        }
        // 5. HTTP 状态码非 200
        if (res.statusCode !== 200) {
            if (res.statusCode === 500) {
                uni.showToast({
                    title: "发送失败，请检查邮箱地址",
                    icon: "none",
                })
            } else {
                uni.showToast({ title: "发送失败，请稍后重试", icon: "none" })
            }
            return
        }

        // 6. 业务逻辑校验 安全检查：确保 res.data 存在且是对象
        const data = res.data
        if (!data || typeof data !== "object") {
            uni.showToast({ title: "服务器返回数据异常", icon: "none" })
            return
        }
        // 7. 检查业务逻辑是否成功（假设 code === 0 表示成功）
        if (data.code !== 0) {
            // 优先使用 detail，其次 message，最后兜底
            const msg = data.detail || data.message || "发送失败，请稍后重试"
            uni.showToast({ title: msg, icon: "none" })
            return
        }
    } catch (err) {
        uni.hideLoading()
        console.error("网络请求异常:", err)
        const msg = err?.errMsg || "网络异常，请检查网络设置"
        uni.showToast({ title: msg, icon: "none" })
        console.log("发送验证码失败", err)
    }
}
// 验证码倒计时
const start = () => {
    interval = setInterval(() => {
        second.value--
        if (second.value <= 0) {
            end()
        } else {
            tips.value = `${second.value}秒后重新发送`
        }
    }, 1000)
}
</script>

<style lang="scss" scoped>
.wrap {
    .send-code {
        border: none;
        background: none;
        color: #3c9cff;
        font-size: 30rpx;
        flex: 0.8;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
    }
    .send-code[disabled] {
        color: #ccc !important;
        opacity: 0.6 !important;
    }

    /* 重要：覆盖 button 的 :active 和 hover */
    .send-code::after {
        border: none !important; /* 去掉小程序 button 的边框 */
    }
}
</style>