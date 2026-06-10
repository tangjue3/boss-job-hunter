<template>
  <div>
    <header class="page-header fade-in">
      <p class="page-eyebrow">岗位列表</p>
      <h1 class="page-title">浏览全部岗位</h1>
      <p class="page-subtitle">共 {{ store.overview.totalJobs }} 个岗位 · 支持搜索、筛选、分页</p>
    </header>

    <FilterBar class="fade-in" />

    <JobList />

    <JobDetail />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useJobsStore } from '@/stores/jobs'
import FilterBar from '@/components/FilterBar.vue'
import JobList from '@/components/JobList.vue'
import JobDetail from '@/components/JobDetail.vue'

const store = useJobsStore()
onMounted(async () => {
  store.size = 200
  await store.loadOverview()
  await store.loadFilterOptions()
  await store.loadJobs()
})
</script>
