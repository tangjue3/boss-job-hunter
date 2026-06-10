<template>
  <span class="typewriter mono">{{ displayText }}<span v-if="showCursor" class="cursor">_</span></span>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

const props = defineProps({
  value: { type: [String, Number], required: true },
  speed: { type: Number, default: 30 },
  startDelay: { type: Number, default: 100 }
})

const displayText = ref('')
const showCursor = ref(false)
let timer = null

const type = (target) => {
  clearTimeout(timer)
  displayText.value = ''
  showCursor.value = true
  const text = String(target)
  let i = 0
  const tick = () => {
    if (i < text.length) {
      displayText.value += text[i]
      i++
      timer = setTimeout(tick, props.speed)
    } else {
      setTimeout(() => { showCursor.value = false }, 1500)
    }
  }
  setTimeout(tick, props.startDelay)
}

watch(() => props.value, (v) => type(v))
onMounted(() => type(props.value))
</script>

<style scoped>
.typewriter { display: inline-block; }
.cursor {
  color: var(--neon-green);
  animation: blink 0.8s steps(1) infinite;
  margin-left: 2px;
}
@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}
</style>
