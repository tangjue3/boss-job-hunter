// popup.js - 列表抓取器控制面板
// 插件1 (list-scout) 专用：只抓列表+写IndexedDB

const captureBtn = document.getElementById('captureBtn')
const downloadJsonBtn = document.getElementById('downloadJsonBtn')
const countBtn = document.getElementById('countBtn')
const clearBtn = document.getElementById('clearBtn')
const status = document.getElementById('status')
const pagesInput = document.getElementById('pagesInput')
const dbStats = document.getElementById('dbStats')

const DB_NAME = 'bossScoutList'
const DB_VERSION = 1
const STORE = 'jobs'

// ============= IndexedDB 封装 =============
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains(STORE)) {
        // keyPath: detailUrl（每条岗位链接是唯一的）
        const store = db.createObjectStore(STORE, { keyPath: 'detailUrl' })
        store.createIndex('firstSeenAt', 'firstSeenAt', { unique: false })
        store.createIndex('company', 'company', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function saveJobs(jobs) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const now = Date.now()
    let added = 0, updated = 0
    let processed = 0
    for (const job of jobs) {
      if (!job.detailUrl) continue
      const getReq = store.get(job.detailUrl)
      getReq.onsuccess = () => {
        const existing = getReq.result
        const putReq = existing
          ? store.put({ ...job, firstSeenAt: existing.firstSeenAt, lastSeenAt: now })
          : store.put({ ...job, firstSeenAt: now, lastSeenAt: now })
        putReq.onsuccess = () => {
          if (existing) updated++; else added++
          processed++
          if (processed === jobs.filter(j => j.detailUrl).length) {
            // 等所有都写完再 resolve
          }
        }
      }
    }
    tx.oncomplete = () => {
      db.close()
      resolve({ added, updated, total: jobs.filter(j => j.detailUrl).length })
    }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

async function getAllJobs() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const req = store.getAll()
    req.onsuccess = () => { db.close(); resolve(req.result || []) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function countJobs() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const req = store.count()
    req.onsuccess = () => { db.close(); resolve(req.result) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function clearDB() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const req = store.clear()
    req.onsuccess = () => { db.close(); resolve() }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

// ============= UI 事件 =============
captureBtn.addEventListener('click', async () => {
  status.className = 'status'
  status.textContent = '📡 正在抓取...'
  captureBtn.disabled = true
  downloadJsonBtn.disabled = true

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })

    if (!tab.url || !tab.url.includes('zhipin.com')) {
      throw new Error('请先打开 Boss直聘 页面')
    }
    if (!tab.url.includes('/web/geek/job')) {
      throw new Error('请打开岗位列表页（搜索结果页）')
    }

    // 第1页
    const firstPage = await extractFromTab(tab.id)
    if (!firstPage.ok) throw new Error(firstPage.error)
    let allJobs = firstPage.data.jobs.slice()
    status.textContent = `✅ 第 1 页：${firstPage.data.count} 个岗位`

    // 翻页
    const maxPages = parseInt(pagesInput.value, 10) || 0
    for (let p = 2; p <= maxPages + 1; p++) {
      status.textContent = `⏳ 翻到第 ${p} 页...`
      const clicked = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: clickNextPage
      })
      const ok = clicked && clicked[0] && clicked[0].result
      if (!ok) {
        status.textContent = `⚠️ 找不到"下一页"，已停止（已抓 ${allJobs.length} 个）`
        break
      }
      await sleep(2500)
      const next = await extractFromTab(tab.id)
      if (!next.ok) throw new Error(next.error)
      if (next.data.count === 0) {
        status.textContent = `⚠️ 第 ${p} 页无数据（已抓 ${allJobs.length} 个）`
        break
      }
      allJobs = allJobs.concat(next.data.jobs)
      status.textContent = `✅ 第 ${p} 页：+${next.data.count}（累计 ${allJobs.length}）`
    }

    if (allJobs.length === 0) {
      status.className = 'status error'
      status.textContent = '❌ 没抓到任何岗位'
      return
    }

    // 去重（页内可能重复）
    const seen = new Set()
    const unique = []
    for (const j of allJobs) {
      if (!j.detailUrl) continue
      if (seen.has(j.detailUrl)) continue
      seen.add(j.detailUrl)
      unique.push(j)
    }

    // 写入 IndexedDB
    status.textContent = `💾 写入数据库：${unique.length} 个岗位...`
    const result = await saveJobs(unique)

    const totalCount = await countJobs()
    status.className = 'status success'
    status.textContent = `🎉 抓取完成：新增 ${result.added}，更新 ${result.updated}，数据库共 ${totalCount} 个岗位`
    dbStats.style.display = 'block'
    dbStats.innerHTML = `📦 数据库：<strong>${totalCount}</strong> 个独立岗位`
    downloadJsonBtn.disabled = false
  } catch (err) {
    status.className = 'status error'
    status.textContent = '❌ ' + err.message
  }

  captureBtn.disabled = false
})

downloadJsonBtn.addEventListener('click', async () => {
  const jobs = await getAllJobs()
  if (jobs.length === 0) {
    status.className = 'status error'
    status.textContent = '❌ 数据库为空'
    return
  }
  const data = {
    url: location.href,
    capturedAt: new Date().toISOString(),
    count: jobs.length,
    jobs
  }
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const ts = formatTimestamp()
  a.download = `boss-list-${ts}.json`
  a.click()
  URL.revokeObjectURL(url)
  status.className = 'status success'
  status.textContent = `📄 已下载 boss-list-${ts}.json（${jobs.length} 个）`
})

// 格式：2026-06-05_143052（精确到秒）
function formatTimestamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

countBtn.addEventListener('click', async () => {
  const n = await countJobs()
  dbStats.style.display = 'block'
  dbStats.innerHTML = `📦 数据库：<strong>${n}</strong> 个独立岗位`
  status.className = 'status success'
  status.textContent = `📦 当前数据库有 ${n} 个岗位`
})

clearBtn.addEventListener('click', async () => {
  if (!confirm('确定要清空数据库吗？此操作不可恢复！')) return
  await clearDB()
  dbStats.style.display = 'none'
  status.className = 'status success'
  status.textContent = '🗑️ 数据库已清空'
  downloadJsonBtn.disabled = true
})

// ============= 工具函数 =============
async function extractFromTab(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, { action: 'extract' }, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: '页面没响应，刷新页面重试' })
        return
      }
      resolve(resp || { ok: false, error: '无响应' })
    })
  })
}

function clickNextPage() {
  const candidates = [
    'a.next',
    'a[ka*="next"]',
    '.page-next',
    '.pager .next',
    '[class*="next"]:not([class*="prev"])',
    'a[href*="page="]'
  ]
  for (const sel of candidates) {
    const el = document.querySelector(sel)
    if (el && el.offsetParent !== null) {
      el.click()
      return true
    }
  }
  const all = document.querySelectorAll('a, button')
  for (const el of all) {
    const t = (el.innerText || '').trim()
    if (t === '下一页' || t.includes('下一页')) {
      if (el.offsetParent !== null) {
        el.click()
        return true
      }
    }
  }
  return false
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

// 启动时显示已抓数量
;(async () => {
  try {
    const n = await countJobs()
    if (n > 0) {
      dbStats.style.display = 'block'
      dbStats.innerHTML = `📦 数据库：<strong>${n}</strong> 个独立岗位`
      downloadJsonBtn.disabled = false
    }
  } catch (e) { /* DB 还没建, 忽略 */ }
})()
