<template>
  <div class="stats-grid">
    <div
      v-for="(item, idx) in cards"
      :key="idx"
      class="hud-panel stat-block fade-in"
      :style="{ animationDelay: idx * 80 + 'ms' }"
    >
      <div class="panel-title">
        <span class="status-led" :class="item.ledClass"></span>
        <span>{{ item.label }}</span>
        <span class="id-tag">[{{ item.id }}]</span>
      </div>
      <div class="stat-content">
        <div class="value" :class="item.colorClass">
          <TypewriterNumber :value="item.value" />
        </div>
        <div v-if="item.unit" class="unit mono">{{ item.unit }}</div>
      </div>
      <div class="stat-spark" v-if="item.spark">
        <div
          v-for="(h, i) in item.spark"
          :key="i"
          class="spark-bar"
          :style="{ height: h + '%' }"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useJobsStore } from '@/stores/jobs'
import TypewriterNumber from '@/components/TypewriterNumber.vue'

const store = useJobsStore()

// Generate fake sparkline bars for each stat
const makeSpark = (n = 12) => {
  const arr = []
  for (let i = 0; i < n; i++) {
    arr.push(20 + Math.random() * 80)
  }
  return arr
}

const cards = computed(() => [
  {
    id: 'N01', label: 'TOTAL NODES', value: store.overview.totalJobs,
    unit: 'JOBS', colorClass: '', ledClass: '', spark: makeSpark()
  },
  {
    id: 'N02', label: 'COMPANIES', value: store.overview.totalCompanies,
    unit: 'ENTITIES', colorClass: 'cyan', ledClass: '', spark: makeSpark()
  },
  {
    id: 'N03', label: 'LOCATIONS', value: store.overview.totalCities,
    unit: 'REGIONS', colorClass: 'purple', ledClass: 'amber', spark: makeSpark()
  },
  {
    id: 'N04', label: 'AVG SALARY', value: store.salaryStats.avgLabel,
    unit: 'K/MONTH', colorClass: 'amber', ledClass: '', spark: makeSpark()
  },
  {
    id: 'N05', label: 'INTEL PACKS', value: store.overview.totalDetails,
    unit: 'JD FETCHED', colorClass: 'pink', ledClass: 'pink', spark: makeSpark()
  }
])
</script>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}
@media (max-width: 1200px) { .stats-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 768px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 480px) { .stats-grid { grid-template-columns: 1fr; } }

.stat-block {
  position: relative;
  min-height: 130px;
  display: flex;
  flex-direction: column;
}
.stat-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  position: relative;
  z-index: 2;
}
.stat-spark {
  position: absolute;
  bottom: 12px;
  right: 16px;
  display: flex;
  gap: 2px;
  align-items: flex-end;
  height: 30px;
  width: 80px;
  z-index: 1;
  opacity: 0.5;
}
.spark-bar {
  flex: 1;
  background: var(--neon-green);
  min-width: 2px;
  transition: height 0.3s;
  box-shadow: 0 0 4px currentColor;
  filter: brightness(0.6);
}
</style>
