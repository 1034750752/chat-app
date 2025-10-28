import { defineStore } from "pinia"
import { ref } from "vue"

export const useMessageStore = defineStore(
  "messageState",
  () => {
    const session_id = ref(null)
    const model = ref(null)

    const clear = () => {
      session_id.value = null
      model.value = null
    }
    const setModel = (value) => {
      model.value = value
    }
    const setSessionId = (value) => {
      session_id.value = value
    }

    return {
      session_id,
      model,
      clear,
      setModel,
      setSessionId,
    }
  },
  {
    persist: {
      key: "message",
      paths: ["session_id", "model"],
    },
  }
)
