// utils/routeGuard.js
export const publicRoutes = ["/pages/user/login", "/pages/user/register"]

export const authRoutes = [
  "/pages/index/index",
  // 所有需要登录的页面
]

// 判断是否需要登录
export const requiresAuth = (path) => {
  return authRoutes.some((route) => path.startsWith(route))
}

// 判断是否公开页面
export const isPublicRoute = (path) => {
  return publicRoutes.includes(path)
}
