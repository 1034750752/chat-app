import { defineStore } from "pinia"
import { ref } from "vue"

export const usePageStore = defineStore("pageState", () => {
  const currentPath = ref("")

  const setCurrentPath = (value) => {
    currentPath.value = value
  }

  return {
    currentPath,
    setCurrentPath,
  }
})
