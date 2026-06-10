/**
 * Chat Store - HR对话助手的状态管理
 */
import { defineStore } from 'pinia'
import api from '@/api'

export const useChatStore = defineStore('chat', {
  state: () => ({
    // 会话列表
    sessions: [],
    currentSessionId: null,

    // 当前会话的消息
    messages: [],
    currentSession: null,

    // 加载状态
    sessionsLoading: false,
    messagesLoading: false,
    sendingMessage: false,

    // AI回复（等待选择）
    pendingAiReply: null,
  }),

  getters: {
    // 当前会话的消息列表
    currentMessages: (state) => state.messages,

    // 获取当前会话信息
    currentSessionInfo: (state) => state.currentSession,

    // 是否有待选择的AI回复
    hasPendingReply: (state) => state.pendingAiReply !== null,
  },

  actions: {
    /**
     * 加载所有会话列表
     */
    async loadSessions() {
      this.sessionsLoading = true
      try {
        const data = await api.chat.getSessions()
        this.sessions = data.sessions
      } catch (error) {
        console.error('加载会话列表失败:', error)
        throw error
      } finally {
        this.sessionsLoading = false
      }
    },

    /**
     * 创建新会话
     */
    async createSession(sessionData) {
      try {
        const result = await api.chat.createSession(sessionData)
        // 刷新列表
        await this.loadSessions()
        // 切换到新会话
        await this.selectSession(result.id)
        return result
      } catch (error) {
        console.error('创建会话失败:', error)
        throw error
      }
    },

    /**
     * 选择会话
     */
    async selectSession(sessionId) {
      this.currentSessionId = sessionId
      this.pendingAiReply = null
      await this.loadMessages(sessionId)
    },

    /**
     * 加载会话的消息历史
     */
    async loadMessages(sessionId) {
      this.messagesLoading = true
      try {
        const data = await api.chat.getSession(sessionId)
        this.currentSession = data.session
        this.messages = data.messages
      } catch (error) {
        console.error('加载消息失败:', error)
        throw error
      } finally {
        this.messagesLoading = false
      }
    },

    /**
     * 发送HR消息，获取AI回复
     */
    async sendHrMessage(sessionId, hrMessage) {
      this.sendingMessage = true
      this.pendingAiReply = null
      try {
        // 先乐观添加HR消息到UI
        const optimisticHrMsg = {
          id: `temp-${Date.now()}`,
          role: 'hr',
          content: hrMessage,
          created_at: new Date().toISOString()
        }
        this.messages.push(optimisticHrMsg)

        // 调用API
        const result = await api.chat.sendMessage(sessionId, hrMessage)

        // 移除乐观消息，添加真实消息
        this.messages = this.messages.filter(m => m.id !== optimisticHrMsg.id)

        // 添加HR消息
        this.messages.push({
          id: `hr-${Date.now()}`,
          role: 'hr',
          content: hrMessage,
          created_at: new Date().toISOString()
        })

        // 保存AI回复到pending
        this.pendingAiReply = {
          messageId: result.message_id,
          analysis: result.analysis,
          options: result.options
        }

        return result
      } catch (error) {
        // 移除乐观消息
        this.messages = this.messages.filter(m => !String(m.id).startsWith('temp-'))
        console.error('发送消息失败:', error)
        throw error
      } finally {
        this.sendingMessage = false
      }
    },

    /**
     * 选择AI选项
     */
    async selectOption(messageId, optionId) {
      try {
        const result = await api.chat.selectOption(messageId, optionId)

        // 找到选中的选项
        const selectedOption = this.pendingAiReply.options.find(o => o.id === optionId)

        // 添加AI回复消息
        this.messages.push({
          id: `ai-${messageId}`,
          role: 'ai_options',
          content: selectedOption?.reply || '',
          ai_options: this.pendingAiReply.options,
          selected_option_id: optionId,
          ai_analysis: this.pendingAiReply.analysis,
          created_at: new Date().toISOString()
        })

        // 添加你发送的消息
        this.messages.push({
          id: result.message_id,
          role: 'you',
          content: result.selected_reply,
          selected_option_id: optionId,
          created_at: new Date().toISOString()
        })

        // 清空pending
        this.pendingAiReply = null

        return result
      } catch (error) {
        console.error('选择选项失败:', error)
        throw error
      }
    },

    /**
     * 删除会话
     */
    async deleteSession(sessionId) {
      try {
        await api.chat.deleteSession(sessionId)
        // 如果删除的是当前会话，清空
        if (this.currentSessionId === sessionId) {
          this.currentSessionId = null
          this.currentSession = null
          this.messages = []
          this.pendingAiReply = null
        }
        // 刷新列表
        await this.loadSessions()
      } catch (error) {
        console.error('删除会话失败:', error)
        throw error
      }
    },

    /**
     * 重置状态
     */
    reset() {
      this.sessions = []
      this.currentSessionId = null
      this.messages = []
      this.currentSession = null
      this.pendingAiReply = null
    }
  }
})
