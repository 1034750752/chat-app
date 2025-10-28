// utils/auth.ts 或直接在页面中
import { useUserStore } from "@/stores/user"
import { BASE_URL } from "@/utils/request.js"

export const saveUserInfo = (data) => {
  uni.setStorageSync("ACCESS_TOKEN", data.access_token)
  uni.setStorageSync("USER_ID", data.user_id)
  uni.setStorageSync("EMAIL", data.email)
}

export const checkTokenValidity = async (token, id, refresh_token) => {
  const userStore = useUserStore()
  try {
    const res = await uni.request({
      url: BASE_URL + "/auth/jwt/verify-token",
      method: "POST",
      header: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      data: {
        user_id: id,
      },
    })
    // FALSE 表示 token 过期
    if (res.statusCode === 200) {
      console.log("token 有效", res)
      return true
    }
    // token 过期，刷新 token
    if (res.statusCode === 411) {
      const res = await uni.request({
        url: BASE_URL + "/auth/jwt/refresh-token",
        method: "POST",
        header: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        data: {
          user_id: id,
          refresh_token: refresh_token,
        },
      })
      // 刷新 token 成功
      if (res.statusCode === 200) {
        userStore.refreshToken(res.data)
        console.log("token 刷新成功", res)
        return true
      } else {
        // 刷新 token 失败 可能是 refresh_token 过期
        console.log("token 刷新失败", res)
        return false
      }
    }
  } catch (error) {
    console.log("checkTokenValidity error", error)
    return false
  }
}
