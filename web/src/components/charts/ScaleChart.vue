<template>
  <ChartCard title="公司规模" subtitle="员工人数分布" :loading="loading" :has-data="hasData" empty-text="需更多详情数据">
    <v-chart class="echarts" :option="option" autoresize />
  </ChartCard>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import api from '@/api'
import ChartCard from '@/components/ChartCard.vue'
import { appleTheme, baseOption } from './_theme.js'

use([CanvasRenderer, PieChart, TooltipComponent, LegendComponent])

const data = ref(null)
const loading = ref(false)
const hasData = computed(() => data.value && data.value.scales.length > 0)

onMounted(async () => {
  loading.value = true
  try { data.value = await api.getScales() }
  finally { loading.value = false }
})

const option = computed(() => {
  if (!data.value) return baseOption
  return {
    ...baseOption,
    tooltip: { ...baseOption.tooltip, trigger: 'item' },
    series: [{
      type: 'pie',
      radius: '70%',
      label: { show: false },
      labelLine: { show: false },
      data: data.value.scales.map((d, i) => ({ ...d, itemStyle: { color: appleTheme.series[i % appleTheme.series.length] } }))
    }]
  }
})
</script>
