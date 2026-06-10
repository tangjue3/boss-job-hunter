<template>
  <div :class="['message-bubble', type]">
    <div class="bubble-header">
      <span class="sender">{{ type === 'hr' ? 'HR' : '我' }}</span>
      <span class="time">{{ formatTime(message.created_at) }}</span>
    </div>
    <div class="bubble-content">{{ message.content }}</div>
  </div>
</template>

<script setup>
import { User, Monitor } from '@element-plus/icons-vue'

const props = defineProps({
  message: { type: Object, required: true },
  type: { type: String, required: true, validator: (v) => ['hr', 'you'].includes(v) }
})

const formatTime = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.message-bubble {
  max-width: 75%;
  padding: 10px 14px;
  border-radius: 16px;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

.message-bubble.hr {
  align-self: flex-start;
  background: var(--bg-tertiary);
  border-bottom-left-radius: 4px;
}

.message-bubble.you {
  align-self: flex-end;
  background: var(--blue);
  color: white;
  border-bottom-right-radius: 4px;
}

.bubble-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 500;
}

.hr .sender {
  color: var(--text-tertiary);
}

.you .sender {
  color: rgba(255, 255, 255, 0.85);
}

.time {
  color: var(--text-quaternary);
  font-weight: 400;
}

.you .time {
  color: rgba(255, 255, 255, 0.6);
}

.bubble-content {
  font-size: 14px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  letter-spacing: -0.01em;
}
</style>
