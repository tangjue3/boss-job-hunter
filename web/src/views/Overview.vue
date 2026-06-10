<template>
  <div>
    <!-- 页面标题 -->
    <header class="page-header fade-in">
      <p class="page-eyebrow">Boss 直聘 · 合肥 · Python</p>
      <h1 class="page-title">数据概览</h1>
      <p class="page-subtitle">{{ subtitle }}</p>
    </header>

    <!-- 4个核心指标卡 -->
    <el-row :gutter="20" class="fade-in-stagger" style="margin-bottom: 32px;">
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-label">岗位数</div>
          <div class="stat-value large">{{ store.overview.totalJobs }}</div>
          <div class="stat-delta up">实时</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-label">公司数</div>
          <div class="stat-value large" style="color: var(--green)">{{ store.overview.totalCompanies }}</div>
          <div class="stat-delta up">独立</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-label">平均薪资</div>
          <div class="stat-value large" style="color: var(--orange)">{{ store.salaryStats.avgLabel }}</div>
          <div class="stat-delta">K/月</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-label">有详情</div>
          <div class="stat-value large" style="color: var(--purple)">{{ store.overview.totalDetails }}</div>
          <div class="stat-delta">JD</div>
        </div>
      </el-col>
    </el-row>

    <!-- 主图表区：薪资 + 城市 -->
    <el-row :gutter="20" class="fade-in-stagger" style="margin-bottom: 20px;">
      <el-col :xs="24" :md="14">
        <SalaryChart />
      </el-col>
      <el-col :xs="24" :md="10">
        <LocationChart />
      </el-col>
    </el-row>

    <!-- 副图表：行业 + 规模 + 福利 + 融资 -->
    <el-row :gutter="20" class="fade-in-stagger">
      <el-col :xs="24" :sm="12">
        <IndustryChart />
      </el-col>
      <el-col :xs="24" :sm="12">
        <ScaleChart />
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useJobsStore } from '@/stores/jobs'
import SalaryChart from '@/components/charts/SalaryChart.vue'
import LocationChart from '@/components/charts/LocationChart.vue'
import IndustryChart from '@/components/charts/IndustryChart.vue'
import ScaleChart from '@/components/charts/ScaleChart.vue'
import JobDetail from '@/components/JobDetail.vue'

const store = useJobsStore()

const subtitle = computed(() => {
  const jobs = store.overview.totalJobs
  const cities = store.overview.totalCities
  if (!jobs) return '加载中...'
  return `共 ${jobs} 个岗位 · 来自 ${cities} 个城市 · 数据更新于 ${lastUpdate.value}`
})

const lastUpdate = computed(() => {
  if (!store.overview.lastUpdate) return ''
  return new Date(store.overview.lastUpdate).toLocaleString('zh-CN', { hour12: false })
})

onMounted(async () => {
  await store.loadOverview()
  await store.loadFilterOptions()
  await store.loadJobs()
})
</script>
