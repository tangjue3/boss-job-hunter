<template>
  <div class="chat-area">
    <!-- 会话头部 -->
    <div class="chat-header">
      <div class="header-info">
        <h3>{{ chatStore.currentSession?.session_title || '对话' }}</h3>
        <el-tag v-if="chatStore.currentSession?.negotiation_stage" size="small" effect="plain" round>
          {{ stageLabel }}
        </el-tag>
      </div>
    </div>

    <!-- 消息列表 -->
    <div class="messages-container" ref="messagesContainer">
      <div v-if="chatStore.messagesLoading" class="loading">
        <el-icon class="is-loading"><Loading /></el-icon>
      </div>

      <template v-else>
        <div v-for="msg in chatStore.messages" :key="msg.id">
          <MessageBubble v-if="msg.role === 'hr'" :message="msg" type="hr" />
          <AiOptionCard
            v-else-if="msg.role === 'ai_options'"
            :message="msg"
            :isPending="false"
          />
          <MessageBubble v-else-if="msg.role === 'you'" :message="msg" type="you" />
        </div>

        <AiOptionCard
          v-if="chatStore.hasPendingReply"
          :message="chatStore.pendingAiReply"
          :isPending="true"
        />
      </template>
    </div>

    <!-- 输入区域 -->
    <div class="chat-input-area">
      <div class="input-wrapper">
        <el-input
          v-model="inputMessage"
          type="textarea"
          :rows="1"
          :autosize="{ minRows: 1, maxRows: 4 }"
          placeholder="粘贴HR的消息..."
          :disabled="chatStore.sendingMessage"
          @keydown.enter.exact.prevent="sendMessage"
        />
        <el-button
          type="primary"
          :icon="Promotion"
          :loading="chatStore.sendingMessage"
          :disabled="!inputMessage.trim()"
          @click="sendMessage"
          class="send-btn"
        />
      </div>
      <div class="input-hint">
        Enter 发送 · Shift+Enter 换行
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { Loading, Promotion } from '@element-plus/icons-vue'
import { useChatStore } from '@/stores/chat'
import MessageBubble from './MessageBubble.vue'
import AiOptionCard from './AiOptionCard.vue'

const chatStore = useChatStore()
const inputMessage = ref('')
const messagesContainer = ref(null)

const stageLabels = {
  'initial_contact': '初次接触',
  'screening': '筛选中',
  'interview_prep': '面试准备',
  'salary_negotiation': '薪资谈判',
  'offer_received': '已收Offer',
  'accepted': '已接受',
  'rejected': '已拒绝'
}

const stageLabel = computed(() => {
  const stage = chatStore.currentSession?.negotiation_stage
  return stageLabels[stage] || '进行中'
})

const scrollToBottom = async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

const sendMessage = async () => {
  const message = inputMessage.value.trim()
  if (!message || chatStore.sendingMessage) return

  inputMessage.value = ''
  await chatStore.sendHrMessage(chatStore.currentSessionId, message)
  scrollToBottom()
}

watch(() => chatStore.messages.length, scrollToBottom)
watch(() => chatStore.hasPendingReply, scrollToBottom)
</script>

<style scoped>
.chat-area {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.chat-header {
  padding: 12px 20px;
  border-bottom: 1px solid var(--border-light);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.header-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-info h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: var(--text-tertiary);
}

.chat-input-area {
  padding: 12px 20px 16px;
  border-top: 1px solid var(--border-light);
  background: var(--bg-elevated);
}

.input-wrapper {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  background: var(--bg-secondary);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  padding: 8px 8px 8px 14px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.input-wrapper:focus-within {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.1);
}

.input-wrapper :deep(.el-textarea__inner) {
  border: none !important;
  box-shadow: none !important;
  background: transparent;
  padding: 6px 0;
  resize: none;
  font-size: 14px;
  line-height: 1.5;
}

.send-btn {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  padding: 0;
}

.input-hint {
  margin-top: 6px;
  font-size: 11px;
  color: var(--text-quaternary);
  text-align: center;
}
</style>
