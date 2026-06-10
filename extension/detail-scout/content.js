// Boss岗位详情抓取器 - 内容脚本
// 插件2 (detail-scout) 专用：只抓详情页JD/公司/福利
// 跑在 Boss直聘 详情页，提取完整岗位信息

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractDetail') {
    try {
      const data = extractJobDetail()
      if (request.diagnose) {
        data.diagnose = diagnoseDetail()
      }
      sendResponse({ ok: true, data })
    } catch (e) {
      sendResponse({ ok: false, error: e.message })
    }
  }
  return true
})

// 诊断详情页：找含"行业/规模/融资/福利"等关键词的元素
function diagnoseDetail() {
  const result = { sideBlocks: [], allTextMatches: [] }
  const keywords = ['行业', '领域', '规模', '人数', '员工', '融资', '已上市',
                    '天使轮', 'A轮', 'B轮', 'C轮', 'D轮', 'IPO',
                    '福利', '五险', '公积金', '带薪', '节日', '团建']
  const seen = new Set()
  document.querySelectorAll('div, p, li, span, ul').forEach(el => {
    if (el.children.length > 8) return
    const t = (el.textContent || '').trim()
    if (!t || t.length > 200) return
    for (const kw of keywords) {
      if (t.includes(kw)) {
        const key = t.substring(0, 50)
        if (seen.has(key)) break
        seen.add(key)
        result.allTextMatches.push({
          tag: el.tagName,
          class: el.className?.toString?.()?.substring(0, 100) || '',
          text: t.substring(0, 100)
        })
        break
      }
    }
  })
  result.allTextMatches = result.allTextMatches.slice(0, 30)
  return result
}

function extractJobDetail() {
  if (!/\/job_detail\//.test(location.pathname)) {
    return { isDetail: false, url: location.href }
  }

  // 1. JD 描述
  const descEl =
    document.querySelector('.job-detail .text') ||
    document.querySelector('.job-sec-text') ||
    document.querySelector('.job-detail-section .text') ||
    document.querySelector('[class*="job-detail"] [class*="text"]')
  const jobDescription = text(descEl)
  const descSections = splitJDBySections(jobDescription)

  // 2. 福利标签（去重）
  const welfareItems = document.querySelectorAll('.tag-all.job-tags span')
  const welfareSet = new Set()
  for (const span of welfareItems) {
    const t = text(span)
    if (t) welfareSet.add(t)
  }
  const welfare = Array.from(welfareSet).join(' / ')

  // 3. 招聘人
  const hrEl = document.querySelector('.job-detail .job-banner .name, .job-primary .name, .job-detail-op')
  const hr = text(hrEl)

  // 4. 公司信息（行业/规模/融资） - 关键字匹配
  const company = parseCompanyCard()

  return {
    isDetail: true,
    url: location.href,
    jobDescription: descSections.description,
    jobRequirements: descSections.requirements,
    jobDescriptionFull: jobDescription,
    welfare,
    hr,
    companyIndustry: company.industry,
    companyScale: company.scale,
    companyStage: company.stage,
    companyIntro: company.intro
  }
}

function splitJDBySections(text) {
  if (!text) return { description: '', requirements: '' }
  const keywords = ['任职要求', '岗位要求', 'Requirements', '任职资格', 'Job Requirements']
  for (const kw of keywords) {
    const idx = text.indexOf(kw)
    if (idx > 0) {
      return {
        description: text.substring(0, idx).trim(),
        requirements: text.substring(idx).trim()
      }
    }
  }
  return { description: text, requirements: '' }
}

function parseCompanyCard() {
  const result = { industry: '', scale: '', stage: '', intro: '' }
  const siderCompany = document.querySelector('.sider-company')
  if (!siderCompany) return result

  const industryKeywords = ['互联网', '电商', '软件', '游戏', '金融', '医疗', '教育',
                            '制造', '零售', '物流', '通信', '服务', '传媒', '广告',
                            '汽车', '房地产', '建筑', '能源', '化工', '农业', '食品',
                            '服装', '智能', '人工智能', '大数据', '云计算', '物联网',
                            'O2O', '企业服务', '信息安全', '半导体', '硬件', '运营商',
                            '生活', '医疗健康', '区块链', '元宇宙', '数据库']
  const scaleKeywords = ['少于', '以下', '以上', '人']
  const stageKeywords = ['融资', '上市', '天使', 'A轮', 'B轮', 'C轮', 'D轮', 'E轮',
                         'IPO', '不需要', '未融资', '战略融资', '并购', '已上市']

  const ps = Array.from(siderCompany.querySelectorAll('p'))
  const dataPs = ps.filter(p => !p.classList.contains('title'))

  for (const p of dataPs) {
    const t = text(p)
    if (!t) continue
    if (!result.industry && industryKeywords.some(kw => t.includes(kw))) {
      result.industry = t.substring(0, 100); continue
    }
    if (!result.scale && (scaleKeywords.some(kw => t.includes(kw)) || /^\d+-\d+/.test(t))) {
      result.scale = t.substring(0, 100); continue
    }
    if (!result.stage && stageKeywords.some(kw => t.includes(kw))) {
      result.stage = t.substring(0, 100); continue
    }
  }
  return result
}

function text(el) {
  return el ? (el.innerText || el.textContent || '').trim() : ''
}
