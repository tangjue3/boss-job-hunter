<template>
  <div class="filter-bar">
    <el-input
      v-model="store.filters.q"
      placeholder="搜索岗位或公司"
      clearable
      style="flex: 1; min-width: 200px; max-width: 320px;"
      @input="onSearch"
    >
      <template #prefix><el-icon><Search /></el-icon></template>
    </el-input>

    <el-select
      v-model="store.filters.city"
      placeholder="所有城市"
      clearable
      filterable
      style="width: 200px;"
      @change="onFilter"
    >
      <el-option
        v-for="opt in store.cityOptions"
        :key="opt.value"
        :label="opt.label"
        :value="opt.value"
      />
    </el-select>

    <el-select
      v-model="store.filters.salary_bucket"
      placeholder="所有薪资"
      clearable
      style="width: 160px;"
      @change="onFilter"
    >
      <el-option label="10K 以下" value="0-10" />
      <el-option label="10-15K" value="10-15" />
      <el-option label="15-20K" value="15-20" />
      <el-option label="20-25K" value="20-25" />
      <el-option label="25-30K" value="25-30" />
      <el-option label="30-40K" value="30-40" />
      <el-option label="40K 以上" value="40-50" />
    </el-select>

    <el-button @click="store.resetFilters">重置</el-button>
  </div>
</template>

<script setup>
import { Search } from '@element-plus/icons-vue'
import { useJobsStore } from '@/stores/jobs'
const store = useJobsStore()

let timer = null
const onSearch = () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    store.page = 1
    store.loadJobs()
  }, 400)
}
const onFilter = () => {
  store.page = 1
  store.loadJobs()
}
</script>
