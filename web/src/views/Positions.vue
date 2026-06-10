<template>
  <div>
    <header class="page-header fade-in">
      <p class="page-eyebrow">岗位分析</p>
      <h1 class="page-title">岗位与公司</h1>
      <p class="page-subtitle">从 {{ store.overview.totalJobs }} 个岗位中分析薪资、城市、行业、规模等维度</p>
    </header>

    <!-- 筛选条 -->
    <FilterBar class="fade-in" />

    <!-- 公司 + 薪资 -->
    <el-row :gutter="20" class="fade-in-stagger" style="margin-bottom: 20px;">
      <el-col :xs="24" :md="14">
        <CompanyChart />
      </el-col>
      <el-col :xs="24" :md="10">
        <SalaryChart />
      </el-col>
    </el-row>

    <!-- 行业 + 规模 + 融资 -->
    <el-row :gutter="20" class="fade-in-stagger" style="margin-bottom: 20px;">
      <el-col :xs="24" :sm="8">
        <IndustryChart />
      </el-col>
      <el-col :xs="24" :sm="8">
        <ScaleChart />
      </el-col>
      <el-col :xs="24" :sm="8">
        <StageChart />
      </el-col>
    </el-row>

    <!-- 岗位列表 -->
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
import SalaryChart from '@/components/charts/SalaryChart.vue'
import CompanyChart from '@/components/charts/CompanyChart.vue'
import IndustryChart from '@/components/charts/IndustryChart.vue'
import ScaleChart from '@/components/charts/ScaleChart.vue'
import StageChart from '@/components/charts/StageChart.vue'

const store = useJobsStore()
onMounted(async () => {
  await store.loadOverview()
  await store.loadFilterOptions()
  await store.loadJobs()
})
</script>
