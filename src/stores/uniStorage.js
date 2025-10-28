// stores/uniStorage.js
export const uniStorage = {
  getItem(key) {
    try {
      const value = uni.getStorageSync(key)
      return value !== null && value !== undefined ? value : null
    } catch (e) {
      console.warn(`[pinia] getStorageSync ${key} failed:`, e)
      return null
    }
  },

  setItem(key, value) {
    try {
      uni.setStorageSync(key, value)
    } catch (e) {
      console.warn(`[pinia] setStorageSync ${key} failed:`, e)
    }
  },

  removeItem(key) {
    try {
      uni.removeStorageSync(key)
    } catch (e) {
      console.warn(`[pinia] removeStorageSync ${key} failed:`, e)
    }
  },
}
