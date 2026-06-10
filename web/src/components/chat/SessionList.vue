<template>
  <div class="session-list">
    <div v-if="chatStore.sessionsLoading" class="loading">
      <el-icon class="is-loading"><Loading /></el-icon>
    </div>

    <div v-else-if="!chatStore.sessions.length" class="no-sessions">
      <p>暂无对话</p>
    </div>

    <div v-else class="sessions">
      <div
        v-for="session in chatStore.sessions"
        :key="session.id"
        :class="['session-item', { active: session.id === chatStore.currentSessionId }]"
        @click="selectSession(session.id)"
      >
        <div class="session-info">
          <div class="session-title">{{ session.session_title || '未命名' }}</div>
          <div class="session-meta">
            <span v-if="session.hr_name">{{ session.hr_name }}</span>
            <span class="time">·</span>
            <span class="time">{{ formatTime(session.updated_at) }}</span>
          </div>
        </div>
        <el-dropdown trigger="click" @command="handleCommand($event, session.id)">
          <el-icon class="more-btn" @click.stop><MoreFilled /></el-icon>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="delete">
                <el-icon><Delete /></el-icon> 删除
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Loading, MoreFilled, Delete } from '@element-plus/icons-vue'
import { useChatStore } from '@/stores/chat'
import { ElMessageBox, ElMessage } from 'element-plus'

const chatStore = useChatStore()

const selectSession = (id) => {
  chatStore.selectSession(id)
}

const formatTime = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时`
  return `${Math.floor(diff / 86400000)}天`
}

const handleCommand = async (command, sessionId) => {
  if (command === 'delete') {
    try {
      await ElMessageBox.confirm('确定删除这个对话吗？', '提示', {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await chatStore.deleteSession(sessionId)
      ElMessage.success('已删除')
    } catch (e) {
      // 取消
    }
  }
}
</script>

<style scoped>
.session-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.loading, .no-sessions {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: var(--text-tertiary);
  font-size: 13px;
}

.sessions {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.session-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.session-item:hover {
  background: rgba(0, 0, 0, 0.04);
}

.session-item.active {
  background: var(--blue);
}

.session-item.active .session-title,
.session-item.active .session-meta,
.session-item.active .time {
  color: white;
}

.session-info {
  flex: 1;
  min-width: 0;
}

.session-title {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  letter-spacing: -0.01em;
}

.session-meta {
  font-size: 12px;
  color: var(--text-tertiary);
  display: flex;
  gap: 4px;
  margin-top: 2px;
}

.more-btn {
  opacity: 0;
  transition: opacity 0.15s ease;
  color: var(--text-tertiary);
  font-size: 14px;
}

.session-item:hover .more-btn {
  opacity: 1;
}

.session-item.active .more-btn {
  color: white;
}
</style>
