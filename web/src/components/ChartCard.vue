<template>
  <div class="chart-card fade-in" v-loading="loading" element-loading-background="rgba(255,255,255,0.6)">
    <div class="card-header">
      <div>
        <h3 class="chart-title">{{ title }}</h3>
        <p v-if="subtitle" class="chart-meta">{{ subtitle }}</p>
      </div>
    </div>
    <slot v-if="hasData" />
    <div v-else class="empty-state">
      <el-icon :size="32" color="var(--text-quaternary)"><DocumentRemove /></el-icon>
      <p style="margin-top: 12px;">{{ emptyText }}</p>
    </div>
  </div>
</template>

<script setup>
import { DocumentRemove } from '@element-plus/icons-vue'
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  hasData: { type: Boolean, default: true },
  emptyText: { type: String, default: '暂无数据' }
})
</script>
