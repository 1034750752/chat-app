<template>
    <view class="wrap">
        <view class="top"></view>
        <view class="content">
            <view class="title">注册账号</view>
            <up-form
                ref="formRef"
                :model="formData"
                label-position="top"
                :border-bottom="false"
            >
                <!-- 邮箱输入 -->
                <up-form-item prop="email">
                    <up-input
                        v-model="formData.email"
                        type="email"
                        placeholder="输入邮箱"
                    />
                </up-form-item>
                <!-- 密码输入 -->
                <up-form-item prop="password">
                    <up-input
                        v-model="formData.password"
                        placeholder="输入密码"
                        :password="true"
                        maxlength="50"
                        :passwordVisibilityToggle="pwd_eye"
                    />
                </up-form-item>
                <!-- 确认密码输入 -->
                <up-form-item prop="confirmPassword">
                    <up-input
                        v-model="formData.confirmPassword"
                        placeholder="确认密码"
                        :password="true"
                        maxlength="50"
                        :passwordVisibilityToggle="conf_pwd_eye"
                    />
                </up-form-item>
                <!-- 验证码输入 -->
                <up-form-item prop="code" v-show="send_code">
                    <up-input
                        v-model="formData.code"
                        placeholder="输入验证码"
                        type="number"
                        maxlength="6"
                    />
                    <ua-sendcode
                        :email="formData.email"
                        @token-generated="handleToken"
                    ></ua-sendcode>
                </up-form-item>

                <view class="tips">使用邮箱验证码注册</view>
                <up-button @click="submit" class="getCaptcha"> 注册 </up-button>
            </up-form>
            <view class="alternative">
                <view style="margin-left: auto">
                    已有账号？<span @tap="toLogin">去登录</span>
                </view>
            </view>
        </view>
    </view>
</template>
  
<script setup>
import { ref, computed, onMounted, nextTick, reactive } from "vue"
import { useUserStore } from "@/stores/index.js"
import { BASE_URL } from "@/utils/request.js"

const userStore = useUserStore()

const tempToken = ref("")
const verifiedToken = ref("")
// 表单引用
const formRef = ref(null)
const formData = reactive({
    email: "",
    password: "",
    confirmPassword: "",
    code: "",
})
// 接收子组件传来的 token
const handleToken = (token) => {
    console.log("子组件传来的 token:", token)
    tempToken.value = token
}
// 响应式表单数据
const isSending = ref(false) // 防止重复点击
// 控制密码可见性（非空时显示眼睛）
const pwd_eye = computed(() => {
    return formData.password !== ""
})
const conf_pwd_eye = computed(() => {
    return formData.confirmPassword !== ""
})
// 邮箱正则（标准格式）
// const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const send_code = computed(() => {
    if (!formData.email || !formData.password || !formData.confirmPassword) {
        return false
    }
    if (!EMAIL_REGEX.test(formData.email)) {
        return false
    }
    return true
})

// 动态设置表单校验规则（推荐使用 setRules）
const initRules = () => {
    const rules = {
        email: [
            {
                required: true,
                message: "请输入邮箱",
                trigger: "blur",
            },
            {
                type: "email",
                message: "请输入正确的邮箱格式",
                trigger: "blur",
            },
        ],
        password: [
            { required: true, message: "请输入密码", trigger: "blur" },
            {
                min: 6,
                max: 25,
                pattern: /^[a-zA-Z0-9._%+-]+$/,
                message: "密码长度为6-25个字母数字._+-",
                trigger: "blur",
            },
        ],
        confirmPassword: [
            { required: true, message: "请确认密码", trigger: "blur" },
            {
                validator: (rule, value, callback) => {
                    if (value !== formData.password) {
                        callback(new Error("两次输入的密码不一致"))
                    } else {
                        callback()
                    }
                },
                trigger: "blur",
            },
        ],
        code: [
            { required: true, message: "请输入验证码", trigger: "blur" },
            {
                validator: (rule, value, callback) => {
                    if (value.length !== 6) {
                        callback(new Error("验证码长度为6位"))
                    } else {
                        callback()
                    }
                },
                trigger: "blur",
            },
        ],
    }

    // 使用 setRules 设置规则（兼容小程序/H5/App）
    if (formRef.value?.setRules) {
        formRef.value.setRules(rules)
    }
}
const register = async () => {
    if (!tempToken.value) return // 验证页面传递过来的临时token不能为空

    try {
        // 1. 开始发送
        uni.showLoading({ title: "注册中..." })

        // 2. 发送 POST 请求
        const res = await uni.request({
            url: BASE_URL + "/auth/user/register",
            method: "POST",
            header: { "Content-Type": "application/json" },
            data: {
                email: formData.email,
                password: formData.password,
                verified_token: verifiedToken.value,
            },
        })
        uni.hideLoading() // 隐藏加载提示
        console.log(res.data)
        console.log(res.statusCode)
        console.log(res)
        // 3. 处理响应
        if (res?.statusCode === 200) {
            // 4. 保存用户信息
            await userStore.login({
                user_id: res?.data?.user_id,
                email: res?.data?.email,
                access_token: res?.data?.access_token,
                refresh_token: res?.data?.refresh_token,
            })
            console.log(userStore)
            console.log(useUserStore.user_id)
            console.log(useUserStore.access_token)
            console.log(useUserStore.refresh_token)
            uni.$u.toast("注册成功，正在跳转登录...")
            // 注册成功后跳转登录页面
            uni.redirectTo({
                url: "/pages/user/login",
            })
        } else {
            const msg = res.data?.detail || res.data?.message || "注册失败"
            uni.$u.toast(msg)
        }
    } catch (err) {
        uni.hideLoading() // 隐藏加载提示
        console.log(err)
        uni.$u.toast(err?.data?.detail || "注册失败")
    }
}
// 跳转到登录页面
const toLogin = () => {
    uni.navigateTo({
        url: "/pages/user/login",
    })
}
const verifyCode = async () => {
    try {
        // 1. 开始发送
        uni.showLoading({ title: "提交验证码..." })
        const res = await uni.request({
            url: BASE_URL + "/auth/email/code-verify-for-register",
            method: "POST",
            header: { "Content-Type": "application/json" },
            data: {
                email: formData.email,
                code: formData.code,
                temp_token: tempToken.value,
            },
        })
        // 验证验证码是否成功
        uni.hideLoading()
        if (res.statusCode === 200) {
            // uni.showToast({ title: "验证成功", icon: "success" })
            // uni.navigateTo({ url: "/pages/user/register" })
            verifiedToken.value = res?.data?.verified_token

            return
        }
        if (res.statusCode !== 200) {
            error.value = true
            console.log(res)
            uni.showToast({
                title: res?.data?.detail || "验证码错误",
                icon: "none",
            })
            return
        }
    } catch (err) {
        uni.hideLoading()
        uni.showToast({
            title: err?.data?.detail || "验证码错误",
            icon: "none",
        })
    }
}

// 提交表单 跳转验证码
const submit = async () => {
    if (!formData.email || !formData.password || !formData.confirmPassword) {
        uni.$u.toast("请填写信息")
        return
    }

    try {
        await formRef.value.validate()
        if (isSending.value) return
        isSending.value = true
        await verifyCode() //  await 等待完成
        await register() //  await 等待完成
    } catch (err) {
        // validate 失败会进 catch
        uni.$u.toast(err[0]?.message || "请检查输入")
    } finally {
        isSending.value = false
    }
}

// 初始化规则
onMounted(() => {
    nextTick(() => {
        initRules()
    })
})

// onUnmounted(() => {
//     // 组件卸载时，重置当前路径
//     console.log("组件卸载时，重置当前路径", pageStore.currentPath)
// })
</script>
<style lang="scss" scoped>
.wrap {
    font-size: 28rpx;

    .content {
        width: 600rpx;
        margin: 0 auto 0;
        padding-top: 300rpx;
        .title {
            text-align: left;
            font-size: 60rpx;
            font-weight: 500;
            margin-bottom: 100rpx;
        }
        input {
            text-align: left;
            margin-bottom: 20rpx;
            height: 70rpx;
            line-height: 70rpx;
        }
        .tips {
            color: $u-info;
            margin-bottom: 60rpx;
            margin-top: 30rpx;
            font-size: 12px;
        }
        .getCaptcha {
            background-color: #f8a603;
            color: #fff;
            border: none;
            font-size: 30rpx;
            padding: 12rpx 0;

            &::after {
                border: none;
            }
        }

        .alternative {
            color: $u-tips-color;
            display: flex;
            justify-content: space-between;
            margin-top: 75rpx;
        }
    }
}
</style>

