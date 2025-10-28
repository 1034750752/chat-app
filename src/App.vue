<style lang="scss">
@import "uview-plus/index.scss";
/*每个页面公共css */
*,
*::before,
*::after {
    box-sizing: border-box;
}
/* 全局设置页面背景为白色 */

ul {
    display: block;
    list-style-type: disc;
    margin-block-start: 0;
    margin-block-end: 0;
    padding-inline-start: 30px;
    unicode-bidi: isolate;
}
p {
    margin-block-end: 0;
}
</style>

<script setup>
import { onLaunch, onShow } from "@dcloudio/uni-app"
import { useUserStore, useMessageStore } from "@/stores/index"
import { checkTokenValidity } from "@/utils/token"
import { requiresAuth, isPublicRoute } from "@/utils/routeGuard"

const userStore = useUserStore()
const messageStore = useMessageStore()

onLaunch((options) => {
    console.log("应用启动路径", options.path)
})
onShow((options) => {
    if (userStore.isLogin && userStore.access_token) {
        const isValid = checkTokenValidity(
            userStore.access_token,
            userStore.user_id,
            userStore.refresh_token
        )
        console.log("token 校验结果", isValid)
        if (!isValid) {
            uni.showToast({
                title: "登录过期，请重新登录",
                icon: "none",
                duration: 1500,
            })
            userStore.logout()
            messageStore.clear()
        }
    }
    let currentPath = options.path || "/pages/user/login"
    if (!currentPath.startsWith("/")) {
        currentPath = "/" + currentPath
    }
    //  场景 1：需要登录的页面，但未登录

    if (requiresAuth(currentPath) && !userStore.isLogin) {
        console.log(" 需要登录，跳转到 login")
        uni.redirectTo({ url: "/pages/user/login" })
        return
    }

    //  场景 2：已登录，却访问公开页面（login/register）
    if (userStore.isLogin && isPublicRoute(currentPath)) {
        console.log(" 已登录，跳转到首页")
        uni.redirectTo({ url: "/pages/index/index" })
        return
    }

    //  其他情况：允许访问（包括未登录访问公开页）
    console.log(" 允许访问:", currentPath)
})
onHide(() => {
    console.log("App Hide")
    console.log("App 进入后台，当前页面:", pageStore.currentPath)
})
</script>

