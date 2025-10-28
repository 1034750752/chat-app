import { defineStore } from "pinia"
import { ref, computed } from "vue"

export const useUserStore = defineStore(
  "user",
  () => {
    const user_id = ref("")
    const email = ref("")
    const access_token = ref("")
    const refresh_token = ref("")

    // 登录状态
    const isLogin = computed(() => !!access_token.value)

    const login = (info) => {
      access_token.value = info.access_token
      refresh_token.value = info.refresh_token
      user_id.value = info.user_id
      email.value = info.email
    }
    const logout = () => {
      access_token.value = ""
      user_id.value = ""
      email.value = ""
      refresh_token.value = ""
      uni.removeStorageSync("user")
      // 插件会自动清除持久化数据
    }
    const refreshToken = (info) => {
      access_token.value = info.access_token
      refresh_token.value = info.refresh_token
    }
    return {
      user_id,
      email,
      access_token,
      refresh_token,
      isLogin,
      refreshToken,
      login,
      logout,
    }
  },
  {
    persist: {
      key: "user",
      paths: ["user_id", "email", "access_token", "refresh_token"],
    },
  }
)
