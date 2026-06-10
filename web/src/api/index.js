import axios from 'axios'
import { ElMessage } from 'element-plus'

const api = axios.create({
  baseURL: '',
  timeout: 120000  // AI回复可能较慢，增加超时时间
})

// Response interceptor - show error toast on failure
api.interceptors.response.use(
  (resp) => resp.data,
  (err) => {
    const msg = err.response?.data?.detail || err.response?.data?.error || err.message || '请求失败'
    ElMessage.error(msg)
    return Promise.reject(err)
  }
)

export default {
  // Jobs
  listJobs: (params) => api.get('/api/jobs', { params }),
  getJob: (url) => api.get('/api/jobs/' + encodeURIComponent(url)),
  getFilters: () => api.get('/api/jobs/filters'),

  // Stats
  getOverview: () => api.get('/api/stats/overview'),
  getSalary: () => api.get('/api/stats/salary'),
  getLocations: () => api.get('/api/stats/locations'),
  getCompanies: () => api.get('/api/stats/companies'),
  getIndustries: () => api.get('/api/stats/industries'),
  getScales: () => api.get('/api/stats/scales'),
  getStages: () => api.get('/api/stats/stages'),
  getWelfare: () => api.get('/api/stats/welfare'),
  getSkills: () => api.get('/api/stats/skills'),

  // Chat - HR对话助手
  chat: {
    getSessions: () => api.get('/api/chat/sessions'),
    getSession: (id) => api.get(`/api/chat/sessions/${id}`),
    createSession: (data) => api.post('/api/chat/sessions', data),
    deleteSession: (id) => api.delete(`/api/chat/sessions/${id}`),

    sendMessage: (sessionId, hrMessage) => api.post('/api/chat/messages', { session_id: sessionId, hr_message: hrMessage }),
    selectOption: (messageId, optionId) => api.patch(`/api/chat/messages/${messageId}/select`, { message_id: messageId, option_id: optionId }),
    getMessages: (sessionId) => api.get(`/api/chat/messages/${sessionId}`),

    exportSession: (sessionId) => api.get(`/api/chat/export/${sessionId}`),
    search: (q, sessionId) => api.get('/api/chat/search', { params: { q, session_id: sessionId } }),
  }
}
