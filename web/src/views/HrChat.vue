<template>
  <div class="hr-chat-page">
    <!-- 左侧：会话列表 -->
    <aside class="session-sidebar">
      <div class="sidebar-header">
        <h3>对话</h3>
        <el-button type="primary" size="small" :icon="Plus" circle @click="showNewSessionDialog" />
      </div>
      <SessionList />
    </aside>

    <!-- 右侧：聊天区域 -->
    <main class="chat-main">
      <ChatArea v-if="chatStore.currentSessionId" />
      <div v-else class="empty-chat">
        <div class="empty-content">
          <el-icon :size="48" color="var(--text-quaternary)"><ChatDotRound /></el-icon>
          <p>选择会话或新建一个</p>
        </div>
      </div>
    </main>

    <!-- 新建会话弹窗 -->
    <el-dialog v-model="newSessionVisible" title="新建对话" width="380px" align-center>
      <el-form :model="newSessionForm" label-position="top">
        <el-form-item label="HR姓名">
          <el-input v-model="newSessionForm.hr_name" placeholder="选填" />
        </el-form-item>
        <el-form-item label="公司名称">
          <el-input v-model="newSessionForm.hr_company" placeholder="如：科大讯飞" />
        </el-form-item>
        <el-form-item label="岗位名称">
          <el-input v-model="newSessionForm.job_title" placeholder="如：Python开发实习生" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="newSessionVisible = false">取消</el-button>
        <el-button type="primary" @click="createNewSession" :loading="creating">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus, ChatDotRound } from '@element-plus/icons-vue'
import { useChatStore } from '@/stores/chat'
import SessionList from '@/components/chat/SessionList.vue'
import ChatArea from '@/components/chat/ChatArea.vue'

const chatStore = useChatStore()

const newSessionVisible = ref(false)
const creating = ref(false)
const newSessionForm = ref({
  hr_name: '',
  hr_company: '',
  job_title: ''
})

onMounted(() => {
  chatStore.loadSessions()
})

const showNewSessionDialog = () => {
  newSessionForm.value = { hr_name: '', hr_company: '', job_title: '' }
  newSessionVisible.value = true
}

const createNewSession = async () => {
  creating.value = true
  try {
    await chatStore.createSession(newSessionForm.value)
    newSessionVisible.value = false
  } finally {
    creating.value = false
  }
}
</script>

<style scoped>
.hr-chat-page {
  display: flex;
  gap: 0;
  background: var(--bg-elevated);
  border: 1px solid var(--border-light);
  border-radius: 16px;
  overflow: hidden;
  height: calc(100vh - 100px);
  min-height: 600px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.session-sidebar {
  width: 260px;
  border-right: 1px solid var(--border-light);
  display: flex;
  flex-direction: column;
  background: rgba(251, 251, 253, 0.6);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.sidebar-header {
  padding: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border-light);
}

.sidebar-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-elevated);
}

.empty-chat {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-content {
  text-align: center;
  color: var(--text-tertiary);
}

.empty-content p {
  margin-top: 12px;
  font-size: 14px;
}
</style>
