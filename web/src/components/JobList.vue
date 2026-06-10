<template>
  <div class="job-list-card fade-in">
    <div class="job-list-toolbar">
      <div>
        <span style="font-size: 14px; font-weight: 600; color: var(--text-primary);">岗位列表</span>
        <span style="color: var(--text-tertiary); font-weight: 400; margin-left: 8px;">
          {{ store.total }} 条 · 已抓详情 <strong style="color: var(--green);">{{ store.overview.totalDetails }}</strong> · 未抓 <strong style="color: var(--text-tertiary);">{{ store.total - store.overview.totalDetails }}</strong>
        </span>
      </div>
      <el-select v-model="store.size" style="width: 120px;" @change="store.setPage(1)">
        <el-option label="48 / 页" :value="48" />
        <el-option label="96 / 页" :value="96" />
        <el-option label="200 / 页" :value="200" />
      </el-select>
    </div>

    <!-- 长表格：固定高度 + 内部滚动 -->
    <div class="table-scroll">
      <table class="job-table">
        <thead>
          <tr>
            <th style="width: 60px;">详情</th>
            <th>岗位</th>
            <th style="width: 110px;">薪资</th>
            <th style="width: 200px;">公司</th>
            <th style="width: 220px;">地点</th>
            <th style="width: 140px;">经验/学历</th>
          </tr>
        </thead>
        <tbody v-loading="store.loading" element-loading-text="加载中...">
          <tr v-for="row in store.jobs" :key="row.detailUrl" @click="store.openJob(row.detailUrl)">
            <td class="status-cell" @click.stop>
              <el-tooltip :content="hasDetail(row) ? '已抓详情' : '无详情'" placement="left">
                <span :class="['detail-badge', hasDetail(row) ? 'has' : 'none']">
                  <el-icon v-if="hasDetail(row)" :size="12"><Check /></el-icon>
                  <el-icon v-else :size="12"><Minus /></el-icon>
                </span>
              </el-tooltip>
            </td>
            <td class="title-cell">
              {{ row.title || '-' }}
              <el-tag v-if="hasDetail(row)" type="success" size="small" effect="plain" class="jd-tag">JD</el-tag>
            </td>
            <td class="salary">{{ row.salary || '-' }}</td>
            <td class="company">{{ row.company || '-' }}</td>
            <td class="location">{{ row.companyLocation || '-' }}</td>
            <td class="tags">{{ row.tags || '-' }}</td>
          </tr>
          <tr v-if="!store.loading && !store.jobs.length">
            <td colspan="6" class="empty-state">没有匹配的岗位</td>
          </tr>
        </tbody>
      </table>
    </div>

    <el-pagination
      v-model:current-page="store.page"
      v-model:page-size="store.size"
      :total="store.total"
      layout="prev, pager, next, jumper"
      @current-change="store.setPage($event)"
    />
  </div>
</template>

<script setup>
import { Check, Minus } from '@element-plus/icons-vue'
import { useJobsStore } from '@/stores/jobs'

const store = useJobsStore()

// jobs API 已经返回 hasDetail 字段，直接用
const hasDetail = (row) => !!row.hasDetail
</script>

<style scoped>
.job-list-card {
  background: var(--bg-elevated);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.job-list-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid var(--border-light);
  flex-wrap: wrap;
  gap: 12px;
}

/* 关键：表格容器固定高度，内部滚动 */
.table-scroll {
  max-height: calc(100vh - 280px);
  overflow-y: auto;
  overflow-x: auto;
}

.job-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.job-table thead {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--bg-tertiary);
}
.job-table thead th {
  text-align: left;
  padding: 12px 24px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  border-bottom: 1px solid var(--border-light);
  white-space: nowrap;
  background: var(--bg-tertiary);
}
.job-table tbody tr {
  border-bottom: 1px solid var(--border-light);
  cursor: pointer;
  transition: background var(--transition);
}
.job-table tbody tr:hover {
  background: var(--bg-secondary);
}
.job-table tbody tr:last-child {
  border-bottom: none;
}
.job-table td {
  padding: 12px 24px;
  color: var(--text-primary);
  vertical-align: middle;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.job-table td.title-cell {
  white-space: normal;
  max-width: 100%;
  overflow: visible;
  text-overflow: clip;
}
.job-table .salary {
  font-weight: 600;
  font-feature-settings: "tnum";
  color: var(--text-primary);
  white-space: nowrap;
}
.job-table .company { color: var(--text-secondary); }
.job-table .location { color: var(--text-tertiary); font-size: 13px; }
.job-table .tags { color: var(--text-tertiary); font-size: 13px; }
.job-table .title-cell {
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
}
.jd-tag {
  font-size: 10px;
  padding: 0 6px;
  height: 18px;
  line-height: 18px;
}

/* 详情状态徽章 */
.status-cell {
  text-align: center;
  width: 60px;
  padding-left: 16px !important;
  padding-right: 8px !important;
}
.detail-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  transition: all 0.2s;
}
.detail-badge.has {
  background: var(--green-light);
  color: var(--green);
}
.detail-badge.none {
  background: var(--bg-secondary);
  color: var(--text-quaternary);
}
.detail-badge:hover {
  transform: scale(1.15);
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-tertiary);
  font-size: 14px;
  white-space: normal;
  max-width: none;
}

@media (max-width: 900px) {
  .job-list-toolbar { padding: 12px 16px; }
  .job-table thead th, .job-table td { padding: 10px 12px; }
}
</style>
