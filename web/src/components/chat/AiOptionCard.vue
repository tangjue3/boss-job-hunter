<template>
  <div class="ai-option-card" :class="{ pending: isPending }">
    <div v-if="analysis" class="analysis-section">
      <div class="analysis-content">
        <span class="label">意图</span>
        <span>{{ analysis.hr_intent }}</span>
        <el-tag v-if="analysis.risk_level" :type="riskType" size="small" effect="plain" round>
          {{ riskLabel }}
        </el-tag>
      </div>
    </div>

    <div class="options-section">
      <div v-for="option in options" :key="option.id" class="option-item">
        <div class="option-reply">{{ option.reply }}</div>
        <div class="option-footer">
          <span class="strategy-name">{{ option.strategy_name }}</span>
          <el-button
            v-if="isPending"
            type="primary"
            size="small"
            round
            :loading="selecting"
            @click="selectOption(option.id)"
          >
            选择
          </el-button>
          <el-tag
            v-else-if="message.selected_option_id === option.id"
            type="success"
            size="small"
            effect="dark"
            round
          >
            ✓ 已选
          </el-tag>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useChatStore } from '@/stores/chat'
import { ElMessage } from 'element-plus'

const props = defineProps({
  message: { type: Object, required: true },
  isPending: { type: Boolean, default: false }
})

const chatStore = useChatStore()
const selecting = ref(false)

const options = computed(() => props.message?.options || props.message?.ai_options || [])
const analysis = computed(() => props.message?.analysis || props.message?.ai_analysis || null)

const riskType = computed(() => {
  const level = analysis.value?.risk_level
  if (level === 'high') return 'danger'
  if (level === 'medium') return 'warning'
  return 'success'
})

const riskLabel = computed(() => {
  const level = analysis.value?.risk_level
  if (level === 'high') return '高风险'
  if (level === 'medium') return '中风险'
  return '低风险'
})

const selectOption = async (optionId) => {
  if (!props.isPending) return
  if (!props.message?.messageId) {
    ElMessage.error('消息ID不存在，请刷新页面重试')
    return
  }

  selecting.value = true
  try {
    await chatStore.selectOption(props.message.messageId, optionId)
    ElMessage.success('已选择，请复制后发送给HR')
  } catch (error) {
    ElMessage.error('选择失败')
  } finally {
    selecting.value = false
  }
}
</script>

<style scoped>
.ai-option-card {
  align-self: flex-end;
  max-width: 85%;
  background: var(--bg-elevated);
  border: 1px solid var(--border-light);
  border-radius: 16px;
  padding: 12px;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

.ai-option-card.pending {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.08);
}

.analysis-section {
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-light);
}

.analysis-content {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}

.analysis-content .label {
  color: var(--text-tertiary);
  font-weight: 500;
}

.option-item {
  padding: 10px 12px;
  background: var(--bg-secondary);
  border-radius: 10px;
  margin-bottom: 6px;
  transition: background 0.15s ease;
}

.option-item:last-child {
  margin-bottom: 0;
}

.option-item:hover {
  background: var(--bg-tertiary);
}

.option-reply {
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--text-primary);
  white-space: pre-wrap;
  word-break: break-word;
  letter-spacing: -0.01em;
}

.option-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}

.strategy-name {
  font-size: 11px;
  color: var(--text-tertiary);
  font-weight: 500;
}
</style>
