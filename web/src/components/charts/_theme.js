// ECharts theme - Apple minimal
// Used by all chart components

export const appleTheme = {
  // Background transparent
  bg: 'transparent',
  // Text
  textPrimary: '#1d1d1f',
  textSecondary: '#6e6e73',
  textTertiary: '#86868b',
  textQuaternary: '#d2d2d7',
  // Lines
  axisLine: '#e5e5e7',
  splitLine: '#f0f0f0',
  // Tooltip
  tooltipBg: 'rgba(29, 29, 31, 0.96)',
  tooltipBorder: 'transparent',
  tooltipText: '#ffffff',
  // Series colors (Apple system colors)
  series: ['#0071e3', '#34c759', '#ff9500', '#ff3b30', '#af52de', '#5ac8fa', '#ff2d55', '#5856d6']
}

// Common base option
export const baseOption = {
  backgroundColor: appleTheme.bg,
  textStyle: {
    fontFamily: '-apple-system, "SF Pro Display", "PingFang SC", "Microsoft YaHei", sans-serif',
    color: appleTheme.textPrimary
  },
  tooltip: {
    backgroundColor: appleTheme.tooltipBg,
    borderColor: appleTheme.tooltipBorder,
    textStyle: { color: appleTheme.tooltipText, fontSize: 13 },
    extraCssText: 'border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.15); padding: 10px 14px;'
  }
}

// Axis default
export const axisStyle = {
  axisLine: { lineStyle: { color: appleTheme.axisLine } },
  axisTick: { show: false },
  axisLabel: { color: appleTheme.textTertiary, fontSize: 11 }
}

export const splitLineStyle = { lineStyle: { color: appleTheme.splitLine, type: 'solid' } }
