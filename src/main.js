import { createSSRApp } from "vue"
import uviewPlus from "uview-plus"
import App from "./App.vue"
import { createPinia } from "pinia"
import { createPersistedState } from "pinia-plugin-persistedstate"
import { uniStorage } from "@/stores/uniStorage.js"

export function createApp() {
  const app = createSSRApp(App)
  const pinia = createPinia()
  pinia.use(
    createPersistedState({
      storage: uniStorage,
    })
  )

  app.use(pinia)
  app.use(uviewPlus)
  return {
    app,
    pinia,
  }
}
