<template>
    <view class="wrap">
        <view class="top"></view>
        <view class="content">
            <view class="title">欢迎登录</view>
            <up-form
                ref="formRef"
                :model="formData || {}"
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

                <view class="tips">点击查看用户守则</view>
                <up-button
                    @click="submit"
                    class="getCaptcha"
                    :disabled="isSending"
                >
                    登录
                </up-button>
            </up-form>
            <view class="alternative">
                <view style="margin-left: auto">
                    没有账号？<span @tap="toRegister">去注册</span>
                </view>
            </view>
        </view>
    </view>
</template>
  
<script setup>
import { ref, computed, onMounted, nextTick, reactive } from "vue"
import { onShow } from "@dcloudio/uni-app"
import { useUserStore } from "@/stores/index.js"
import { BASE_URL } from "@/utils/request.js"

const userStore = useUserStore()
// 响应式表单数据
const formData = reactive({
    email: "",
    password: "",
})
const isSending = ref(false) // 防止重复点击
// 控制密码可见性（非空时显示眼睛）
const pwd_eye = computed(() => {
    return formData.password !== ""
})
// 表单引用
const formRef = ref(null)
// 跳转注册页面
const toRegister = () => {
    uni.navigateTo({ url: "/pages/user/register" })
}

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
    }

    // 使用 setRules 设置规则（兼容小程序/H5/App）
    if (formRef.value?.setRules) {
        formRef.value.setRules(rules)
    }
}
// 提交表单 登录
const submit = async () => {
    // 普通校验：确保所有字段都有值
    if (!formData?.email || !formData?.password) {
        uni.$u.toast("请填写信息")
        return
    }
    try {
        await formRef.value.validate()
        if (isSending.value) return
        isSending.value = true
        await login() //  await 等待完成
    } catch (err) {
        // validate 失败会进 catch
        uni.$u.toast(err[0]?.message || "请检查输入")
    } finally {
        isSending.value = false
    }
}
const login = async () => {
    try {
        // 1. 开始发送
        uni.showLoading({ title: "登录中..." })
        // 2. 发送 POST 请求
        const res = await uni.request({
            url: BASE_URL + "/auth/user/login",
            method: "POST",
            header: {
                "Content-Type": "application/json",
                "X-Client-Type": "app",
            },
            data: {
                email: formData?.email || "",
                password: formData?.password || "",
            },
        })
        uni.hideLoading() // 隐藏加载提示
        // 3. 处理响应
        if (res.statusCode === 200) {
            uni.showToast({
                title: "登录成功",
                icon: "success",
                duration: 1500,
            })
            // 登录成功后调用登录方法
            userStore.login(res.data)
            console.log(res.data)
            // 登录成功后跳转聊天页面
            uni.redirectTo({
                url: "/pages/index/index",
            })
        } else {
            uni.$u.toast(res?.data?.detail || "登录失败")
        }
    } catch (err) {
        console.log(err)
        uni.$u.toast(err?.data?.detail || "登录失败")
    } finally {
        // 无论成功失败，都恢复按钮状态
        isSending.value = false
    }
}

// 初始化规则
onMounted(() => {
    nextTick(() => {
        initRules()
    })
})
onShow(() => {
    // 页面显示时检查登录状态
    if (userStore.isLogin) {
        uni.redirectTo({ url: "/pages/index/index" })
    }
})
// 初始化用户存储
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

