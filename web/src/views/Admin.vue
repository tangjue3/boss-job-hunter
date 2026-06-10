<template>
  <div>
    <header class="page-header fade-in">
      <p class="page-eyebrow">数据导入</p>
      <h1 class="page-title">导入 JSON 文件</h1>
      <p class="page-subtitle">把插件导出的 JSON 文件拖到下方区域，自动写入数据库</p>
    </header>

    <!-- 导出无详情岗位 -->
    <div class="card fade-in" style="margin-bottom: 32px;">
      <div class="card-header">
        <div>
          <h3 class="chart-title">导出无详情的岗位</h3>
          <p class="chart-meta">把还没抓详情的岗位导出成 JSON，给 detail-scout 插件用</p>
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 8px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 14px; color: var(--text-secondary);">导出数量</span>
          <el-input-number v-model="exportLimit" :min="1" :max="500" :step="10" style="width: 140px;" />
        </div>
        <el-button type="primary" @click="exportNoDetail" :loading="exporting">
          <el-icon><Download /></el-icon> 导出 JSON
        </el-button>
        <div style="margin-left: auto; font-size: 13px; color: var(--text-tertiary);">
          数据库中还有 <strong style="color: var(--text-primary);">{{ noDetailCount }}</strong> 个岗位未抓详情
        </div>
      </div>
    </div>

    <!-- 当前数据库状态 -->
    <el-row :gutter="20" class="fade-in" style="margin-bottom: 32px;">
      <el-col :xs="12" :sm="8">
        <div class="stat-card">
          <div class="stat-label">岗位数</div>
          <div class="stat-value" style="color: var(--text-primary)">{{ stats.jobs ?? '-' }}</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="8">
        <div class="stat-card">
          <div class="stat-label">详情数</div>
          <div class="stat-value" style="color: var(--green)">{{ stats.details ?? '-' }}</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="8">
        <div class="stat-card">
          <div class="stat-label">数据库</div>
          <div class="stat-value" style="color: var(--blue); font-size: 24px; line-height: 1.5;">MySQL</div>
        </div>
      </el-col>
    </el-row>

    <!-- 拖拽区 -->
    <el-row :gutter="20" class="fade-in-stagger" style="margin-bottom: 32px;">
      <el-col :xs="24" :md="12">
        <div
          class="dropzone"
          :class="{ active: dragOverList, done: results.list }"
          @dragover.prevent="dragOverList = true"
          @dragleave="dragOverList = false"
          @drop.prevent="onDrop($event, 'list')"
          @click="triggerInput('list')"
        >
          <input
            ref="fileInputList"
            type="file"
            accept=".json"
            style="display: none"
            @change="onFileChange($event, 'list')"
          />
          <div class="dropzone-icon">
            <el-icon :size="40"><Document /></el-icon>
          </div>
          <div class="dropzone-title">📋 列表数据</div>
          <div class="dropzone-hint">拖入 <code>boss-list-*.json</code> 或点击选择</div>
          <div v-if="uploading.list" class="dropzone-loading">
            <el-icon class="rotating"><Loading /></el-icon> 上传中...
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :md="12">
        <div
          class="dropzone"
          :class="{ active: dragOverDetail, done: results.detail }"
          @dragover.prevent="dragOverDetail = true"
          @dragleave="dragOverDetail = false"
          @drop.prevent="onDrop($event, 'detail')"
          @click="triggerInput('detail')"
        >
          <input
            ref="fileInputDetail"
            type="file"
            accept=".json"
            style="display: none"
            @change="onFileChange($event, 'detail')"
          />
          <div class="dropzone-icon">
            <el-icon :size="40"><Tickets /></el-icon>
          </div>
          <div class="dropzone-title">📄 详情数据</div>
          <div class="dropzone-hint">拖入 <code>boss-detail-*.json</code> 或点击选择</div>
          <div v-if="uploading.detail" class="dropzone-loading">
            <el-icon class="rotating"><Loading /></el-icon> 上传中...
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 上传结果 -->
    <div v-if="results.list || results.detail" class="fade-in" style="margin-bottom: 32px;">
      <h3 style="font-size: 17px; font-weight: 600; margin: 0 0 12px;">最近导入</h3>
      <el-row :gutter="20">
        <el-col v-if="results.list" :xs="24" :md="12">
          <div class="result-card list">
            <div class="result-header">
              <el-icon :size="20" color="var(--blue)"><Document /></el-icon>
              <strong>{{ results.list.filename }}</strong>
            </div>
            <div class="result-stats">
              <div class="result-stat">
                <div class="result-num">{{ results.list.added }}</div>
                <div class="result-lbl">新增</div>
              </div>
              <div class="result-stat">
                <div class="result-num">{{ results.list.updated }}</div>
                <div class="result-lbl">更新</div>
              </div>
              <div class="result-stat">
                <div class="result-num">{{ results.list.skipped }}</div>
                <div class="result-lbl">跳过</div>
              </div>
              <div class="result-stat">
                <div class="result-num total">{{ results.list.total }}</div>
                <div class="result-lbl">总数</div>
              </div>
            </div>
          </div>
        </el-col>
        <el-col v-if="results.detail" :xs="24" :md="12">
          <div class="result-card detail">
            <div class="result-header">
              <el-icon :size="20" color="var(--orange)"><Tickets /></el-icon>
              <strong>{{ results.detail.filename }}</strong>
            </div>
            <div class="result-stats">
              <div class="result-stat">
                <div class="result-num">{{ results.detail.added }}</div>
                <div class="result-lbl">新增</div>
              </div>
              <div class="result-stat">
                <div class="result-num">{{ results.detail.updated }}</div>
                <div class="result-lbl">更新</div>
              </div>
              <div class="result-stat">
                <div class="result-num">{{ results.detail.skipped }}</div>
                <div class="result-lbl">跳过</div>
              </div>
              <div class="result-stat">
                <div class="result-num total">{{ results.detail.total }}</div>
                <div class="result-lbl">总数</div>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>
    </div>

    <!-- 导入历史 -->
    <div class="card fade-in">
      <div class="card-header">
        <h3 class="chart-title">导入历史</h3>
        <el-button @click="loadHistory" link>刷新</el-button>
      </div>
      <el-table v-if="history.length" :data="history" stripe size="small">
        <el-table-column prop="filename" label="文件名" min-width="200" show-overflow-tooltip />
        <el-table-column prop="importedAt" label="导入时间" width="180" />
        <el-table-column prop="listCount" label="列表数" width="100" align="right" />
        <el-table-column prop="detailCount" label="详情数" width="100" align="right" />
      </el-table>
      <div v-else class="empty-state">还没有导入记录</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Document, Tickets, Loading, Download } from '@element-plus/icons-vue'
import axios from 'axios'

const stats = ref({ jobs: 0, details: 0 })
const history = ref([])
const noDetailCount = ref(0)
const exportLimit = ref(20)
const exporting = ref(false)

const dragOverList = ref(false)
const dragOverDetail = ref(false)
const uploading = ref({ list: false, detail: false })
const results = ref({ list: null, detail: null })

const fileInputList = ref(null)
const fileInputDetail = ref(null)

const loadStats = async () => {
  try {
    const r = await axios.get('/api/admin/stats')
    stats.value = r.data
  } catch (e) { console.error(e) }
}

const loadNoDetailCount = async () => {
  try {
    const r = await axios.get('/api/admin/count/no-detail')
    noDetailCount.value = r.data.count
  } catch (e) { console.error(e) }
}

const exportNoDetail = async () => {
  exporting.value = true
  try {
    const r = await axios.get(`/api/admin/export/no-detail?limit=${exportLimit.value}`, {
      responseType: 'blob'
    })
    // Extract filename from Content-Disposition header
    const cd = r.headers['content-disposition'] || ''
    const match = cd.match(/filename="?([^"]+)"?/)
    const filename = match ? match[1] : `boss-list-no-detail-${exportLimit.value}.json`

    const url = URL.createObjectURL(r.data)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success(`已导出 ${filename}`)
  } catch (e) {
    ElMessage.error('导出失败：' + (e.response?.data?.error || e.message))
  } finally {
    exporting.value = false
  }
}

const loadHistory = async () => {
  try {
    const r = await axios.get('/api/admin/history')
    history.value = r.data.history || []
  } catch (e) { console.error(e) }
}

const triggerInput = (type) => {
  if (type === 'list') fileInputList.value?.click()
  else fileInputDetail.value?.click()
}

const onFileChange = (e, type) => {
  const file = e.target.files?.[0]
  if (file) uploadFile(file, type)
  e.target.value = ''
}

const onDrop = (e, type) => {
  if (type === 'list') dragOverList.value = false
  else dragOverDetail.value = false
  const file = e.dataTransfer.files?.[0]
  if (file) uploadFile(file, type)
}

const uploadFile = async (file, type) => {
  if (!file.name.endsWith('.json')) {
    ElMessage.error('只支持 .json 文件')
    return
  }
  uploading.value[type] = true
  const form = new FormData()
  form.append('file', file)
  try {
    const url = type === 'list' ? '/api/admin/import/list' : '/api/admin/import/detail'
    const r = await axios.post(url, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    if (r.data.ok) {
      const res = r.data
      ElMessage.success(
        `${type === 'list' ? '列表' : '详情'} 导入成功：${res.filename}（新增 ${res.added} / 更新 ${res.updated} / 跳过 ${res.skipped}）`
      )
      results.value[type] = res
      await loadStats()
      await loadHistory()
    } else {
      ElMessage.error('导入失败：' + r.data.error)
    }
  } catch (e) {
    ElMessage.error('上传失败：' + (e.response?.data?.error || e.message))
  } finally {
    uploading.value[type] = false
  }
}

onMounted(async () => {
  await loadStats()
  await loadHistory()
  await loadNoDetailCount()
})
</script>

<style scoped>
.dropzone {
  background: var(--bg-elevated);
  border: 2px dashed var(--border);
  border-radius: var(--radius-lg);
  padding: 48px 24px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.dropzone:hover {
  border-color: var(--blue);
  background: var(--blue-light);
}
.dropzone.active {
  border-color: var(--blue);
  border-style: solid;
  background: var(--blue-light);
  transform: scale(1.01);
  box-shadow: var(--shadow);
}
.dropzone.done {
  border-color: var(--green);
  border-style: solid;
  background: var(--green-light);
}
.dropzone-icon {
  color: var(--text-tertiary);
  margin-bottom: 4px;
}
.dropzone.active .dropzone-icon,
.dropzone:hover .dropzone-icon {
  color: var(--blue);
}
.dropzone.done .dropzone-icon {
  color: var(--green);
}
.dropzone-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--text-primary);
}
.dropzone-hint {
  font-size: 13px;
  color: var(--text-tertiary);
}
.dropzone-hint code {
  background: var(--bg-secondary);
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'SF Mono', Menlo, monospace;
  font-size: 12px;
  color: var(--text-primary);
}
.dropzone-loading {
  margin-top: 12px;
  color: var(--blue);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.rotating {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}

.result-card {
  background: var(--bg-elevated);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  padding: 20px;
  margin-bottom: 16px;
}
.result-card.list { border-left: 3px solid var(--blue); }
.result-card.detail { border-left: 3px solid var(--orange); }
.result-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  color: var(--text-primary);
}
.result-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}
.result-stat {
  text-align: center;
}
.result-num {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1;
  font-feature-settings: "tnum";
}
.result-num.total { color: var(--blue); }
.result-lbl {
  font-size: 11px;
  color: var(--text-tertiary);
  margin-top: 4px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
</style>
