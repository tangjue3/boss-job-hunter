<template>
  <ChartCard title="技能词频" subtitle="从岗位JD中提取" :loading="loading" :has-data="hasData" empty-text="需更多详情JD">
    <v-chart class="echarts-tall" :option="option" autoresize />
  </ChartCard>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import 'echarts-wordcloud'
import api from '@/api'
import ChartCard from '@/components/ChartCard.vue'
import { appleTheme, baseOption } from './_theme.js'

use([CanvasRenderer, TooltipComponent])

const data = ref(null)
const loading = ref(false)
const hasData = computed(() => data.value && data.value.skills.length > 0)

onMounted(async () => {
  loading.value = true
  try { data.value = await api.getSkills() }
  finally { loading.value = false }
})

const option = computed(() => {
  if (!data.value) return baseOption
  const items = data.value.skills.slice(0, 40)
  return {
    ...baseOption,
    tooltip: { ...baseOption.tooltip, formatter: (p) => `${p.name}: <b>${p.value}</b>` },
    series: [{
      type: 'wordCloud',
      shape: 'circle',
      left: 'center', top: 'center',
      width: '95%', height: '95%',
      sizeRange: [14, 44],
      rotationRange: [-30, 30],
      gridSize: 8,
      drawOutOfBound: false,
      textStyle: {
        fontFamily: '-apple-system, "SF Pro Display", "PingFang SC", sans-serif',
        fontWeight: '500',
        color: () => appleTheme.series[Math.floor(Math.random() * appleTheme.series.length)]
      },
      emphasis: { textStyle: { fontWeight: 'bold' } },
      data: items.map(s => ({ name: s.name, value: s.count }))
    }]
  }
})
</script>
