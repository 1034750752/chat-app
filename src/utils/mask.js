// src/utils/mask.js
/**
 * 手机号脱敏：138****5678
 */
export function maskPhone(phone) {
  if (!phone) return ""
  const str = phone.toString()
  return str.length > 7 ? str.slice(0, 3) + "****" + str.slice(-4) : str
}

/**
 * 邮箱脱敏：e******@gmail.com
 */
export function maskEmail(email) {
  // 邮箱为空或格式错误时直接返回
  if (!email || !email.includes("@")) return email
  // 邮箱格式正确时进行脱敏  == 分两段处理
  const [username, domain] = email.split("@")
  // 用户名长度小于等于2时，直接返回 第一个字符 + '*' + '@' + 域名
  if (username.length <= 2) {
    return username[0] + "*@" + domain
  }
  // 用户名长度大于2时，返回 第一个字符 + '*' + 最后一个字符 + '@' + 域名
  return (
    username[0] +
    "*".repeat(username.length - 2) +
    username.slice(-2) +
    "@" +
    domain
  )
}
