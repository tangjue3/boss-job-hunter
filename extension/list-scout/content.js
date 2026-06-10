// Boss岗位列表抓取器 - 内容脚本
// 插件1 (list-scout) 专用：只抓列表，不抓详情
// 跑在 Boss直聘 列表页，提取岗位基本信息

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extract') {
    try {
      const data = extractJobs(request.diagnose)
      sendResponse({ ok: true, data })
    } catch (e) {
      sendResponse({ ok: false, error: e.message })
    }
  }
  return true
})

function extractJobs(diagnose) {
  // 岗位列表：ul.rec-job-list > li.job-card-box
  const cards = document.querySelectorAll('li.job-card-box')

  if (cards.length === 0) {
    return {
      url: location.href,
      capturedAt: new Date().toISOString(),
      count: 0,
      jobs: [],
      warning: '未找到岗位卡片。请确认在岗位列表页（URL含 /web/geek/job）。'
    }
  }

  const jobs = []
  for (const card of cards) {
    const job = parseCard(card)
    if (job.title) jobs.push(job)
  }

  const result = {
    url: location.href,
    capturedAt: new Date().toISOString(),
    count: jobs.length,
    jobs
  }

  // 诊断模式：返回第一个卡片的薪资DOM全貌
  if (diagnose) {
    const firstCard = cards[0]
    if (firstCard) {
      const salaryEl = firstCard.querySelector('.job-salary')
      let charCodes = null
      if (salaryEl) {
        const text = salaryEl.textContent
        charCodes = {
          text,
          length: text.length,
          chars: Array.from(text).map(c => ({
            char: c,
            code: c.charCodeAt(0).toString(16)
          }))
        }
      }
      const allSalaryEls = document.querySelectorAll('.job-salary')
      const salarySamples = Array.from(allSalaryEls).slice(0, 5).map(el => ({
        text: el.textContent,
        codes: Array.from(el.textContent).map(c => c.charCodeAt(0).toString(16))
      }))
      result.diagnose = { charCodes, salarySamples }
    }
  }

  return result
}

function parseCard(card) {
  // 岗位名
  const titleEl =
    card.querySelector('.job-name') ||
    card.querySelector('.job-title a') ||
    card.querySelector('a[href*="/job_detail/"]')
  const title = text(titleEl)

  // 详情链接
  const detailEl =
    card.querySelector('a[href*="/job_detail/"]') ||
    card.querySelector('a.job-name')
  const detailPath = detailEl ? detailEl.getAttribute('href') : ''
  const detailUrl = detailPath
    ? new URL(detailPath, location.origin).href
    : ''

  // 薪资（处理WebFont乱码）
  const salaryEl = card.querySelector('.job-salary')
  const salary = extractSalary(salaryEl)

  // 标签：经验、学历等
  const tagItems = card.querySelectorAll('.tag-list li')
  const tags = Array.from(tagItems).map(t => text(t)).filter(Boolean)

  // 公司名
  const companyEl =
    card.querySelector('.boss-info .boss-name') ||
    card.querySelector('.boss-name') ||
    card.querySelector('.company-name')
  const company = text(companyEl)

  // 公司地点
  const locationEl = card.querySelector('.company-location')
  const companyLocation = text(locationEl)

  // 行业/福利标签
  const labelItems = card.querySelectorAll('.job-label-list li')
  const labels = Array.from(labelItems).map(t => text(t)).filter(Boolean)

  // 招聘人
  const hrEl = card.querySelector('.info-public, .boss-info .public')
  const hr = text(hrEl)

  return {
    title,
    salary,
    company,
    companyLocation,
    tags: tags.join(' / '),
    labels: labels.join(' / '),
    hr,
    detailUrl
  }
}

function text(el) {
  return el ? (el.innerText || el.textContent || '').trim() : ''
}

// 薪资提取：处理WebFont字形替换
// Boss直聘把"0-9"映射到 PUA 私有用区字符 U+E031 ~ U+E03A
// 规律：U+E031=1, U+E032=2, ..., U+E039=9, U+E03A=0
function extractSalary(el) {
  if (!el) return ''
  const raw = el.textContent || ''
  const map = {}
  for (let i = 0; i < 10; i++) {
    map[String.fromCharCode(0xe031 + i)] = String((i + 1) % 10)
  }
  const puaChars = Object.keys(map).join('')
  const puaRegex = new RegExp('[' + puaChars + ']', 'g')
  return raw.replace(puaRegex, (ch) => map[ch] || ch).trim()
}
