// ===== 侧边栏交互 =====
const $ = (id) => document.getElementById(id);
const CFG_FIELDS = ['aiProvider', 'aiKey', 'aiBaseUrl', 'aiModel', 'resumeText', 'keyword', 'city', 'count', 'minSalary', 'blacklist'];

// 折叠
document.querySelectorAll('.card-h[data-toggle]').forEach(h => {
  h.addEventListener('click', () => {
    const body = $(h.dataset.toggle);
    body.style.display = body.style.display === 'none' ? 'block' : 'none';
  });
});

// 自定义服务商输入区显隐
function updateCustomAi() {
  $('customAiRow').style.display = $('aiProvider').value === 'custom' ? 'block' : 'none';
}
$('aiProvider').addEventListener('change', updateCustomAi);

// 载入配置（兼容旧版：dsKey → aiKey）
chrome.storage.local.get(CFG_FIELDS.concat(['resumeImage', 'dsKey']), (d) => {
  CFG_FIELDS.forEach(f => { if (d[f] !== undefined && $(f)) $(f).value = d[f]; });
  if (!d.aiKey && d.dsKey) $('aiKey').value = d.dsKey;
  if (!d.aiProvider) $('aiProvider').value = 'deepseek';
  updateCustomAi();
  if (d.resumeImage) showImg(d.resumeImage);
});

// 自定义服务商域名：按需请求可选主机权限
async function ensureAiPermission() {
  if ($('aiProvider').value !== 'custom') return true;
  const url = $('aiBaseUrl').value.trim();
  if (!url) return true;
  try {
    const origin = new URL(url).origin + '/*';
    const has = await chrome.permissions.contains({ origins: [origin] });
    if (has) return true;
    return await chrome.permissions.request({ origins: [origin] });
  } catch (e) {
    addLog('权限请求失败：' + e.message, 'error');
    return false;
  }
}

function showImg(dataUrl) { $('imgPrev').innerHTML = '<img src="' + dataUrl + '">'; }

$('resumeImg').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const MAX_W = 800, MAX_H = 1200, QUALITY = 0.7;
      let w = img.naturalWidth, h = img.naturalHeight;
      if (w > MAX_W || h > MAX_H) { const r = Math.min(MAX_W / w, MAX_H / h); w *= r; h *= r; }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      const compressed = c.toDataURL('image/jpeg', QUALITY);
      showImg(compressed); chrome.storage.local.set({ resumeImage: compressed });
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

$('saveCfg').addEventListener('click', async () => {
  await ensureAiPermission();
  const obj = {};
  CFG_FIELDS.forEach(f => { obj[f] = $(f).value.trim ? $(f).value.trim() : $(f).value; });
  chrome.storage.local.set(obj, () => { const s = $('saved'); s.style.display = 'inline'; setTimeout(() => s.style.display = 'none', 1500); });
});

function saveCfgSync() {
  return new Promise(res => {
    const obj = {};
    CFG_FIELDS.forEach(f => { obj[f] = $(f).value.trim ? $(f).value.trim() : $(f).value; });
    chrome.storage.local.set(obj, res);
  });
}

// 运行控制
$('btnCollect').addEventListener('click', async () => {
  if (!$('aiKey').value.trim()) return addLog('请先填 AI API Key', 'error');
  if (!$('keyword').value.trim()) return addLog('请先填岗位关键词', 'error');
  if ($('aiProvider').value === 'custom' && !$('aiBaseUrl').value.trim()) return addLog('自定义服务商需填写接口地址', 'error');
  const permOk = await ensureAiPermission();
  if (!permOk) addLog('未授予接口域名访问权限，AI 调用可能失败，可在扩展详情页手动允许', 'warn');
  await saveCfgSync();
  $('reviewCard').style.display = 'none';
  setRunning(true);
  chrome.runtime.sendMessage({ type: 'START_COLLECT' });
});

$('btnDeliver').addEventListener('click', () => {
  const ids = Array.from(document.querySelectorAll('.job-item input:checked')).map(c => c.dataset.id);
  if (!ids.length) return addLog('请至少勾选一个岗位', 'error');
  setRunning(true);
  addLog('开始投递 ' + ids.length + ' 个岗位', 'info');
  chrome.runtime.sendMessage({ type: 'START_DELIVER', jobIds: ids });
});

$('btnPause').addEventListener('click', () => {
  if ($('btnPause').textContent === '暂停') { $('btnPause').textContent = '继续'; chrome.runtime.sendMessage({ type: 'PAUSE' }); }
  else { $('btnPause').textContent = '暂停'; chrome.runtime.sendMessage({ type: 'RESUME' }); }
});
$('btnStop').addEventListener('click', () => { chrome.runtime.sendMessage({ type: 'STOP' }); setRunning(false); });
$('btnReset').addEventListener('click', () => { chrome.runtime.sendMessage({ type: 'RESET' }); $('reviewCard').style.display = 'none'; setRunning(false); });
$('clearLog').addEventListener('click', () => { $('log').innerHTML = ''; });

$('selAll').addEventListener('change', (e) => {
  document.querySelectorAll('.job-item:not(.skip) input').forEach(c => c.checked = e.target.checked);
});

function setRunning(running) {
  $('btnCollect').disabled = running;
  $('btnPause').disabled = !running;
  $('btnStop').disabled = !running;
  if (!running) $('btnPause').textContent = '暂停';
}

// 渲染审核列表
function renderReview(screened) {
  const matched = screened.filter(j => j.match);
  const skipped = screened.filter(j => !j.match);
  $('reviewCount').textContent = '匹配 ' + matched.length + ' / ' + screened.length;
  let html = '';
  matched.forEach(j => {
    html += '<div class="job-item"><input type="checkbox" checked data-id="' + esc(j.id) + '">'
      + '<div class="job-main"><div class="job-title">' + esc(j.name) + '</div>'
      + '<div class="job-sub">' + esc(j.company) + ' · ' + esc(j.salary) + '</div>'
      + '<div class="job-reason m">✓ ' + esc(j.reason) + '</div></div></div>';
  });
  skipped.forEach(j => {
    const badge = j.filteredByRule ? '<span class="badge-rule">规则过滤</span>' : '';
    html += '<div class="job-item skip"><input type="checkbox" disabled data-id="' + esc(j.id) + '">'
      + '<div class="job-main"><div class="job-title">' + esc(j.name) + '</div>'
      + '<div class="job-sub">' + esc(j.company) + ' · ' + esc(j.salary) + '</div>'
      + '<div class="job-reason s">✗ ' + badge + esc(j.reason) + '</div></div></div>';
  });
  $('reviewList').innerHTML = html || '<div class="job-sub">无岗位</div>';
  $('reviewCard').style.display = 'block';
}
function esc(s) { return (s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// 消息接收
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'LOG') addLog(msg.text, msg.level);
  if (msg.type === 'PROGRESS') $('progText').textContent = (msg.label ? msg.label + ' ' : '') + msg.cur + '/' + msg.total;
  if (msg.type === 'PHASE') {
    const map = { idle: '未开始', collecting: '收集中', screening: 'AI筛选中', review: '待审核', delivering: '投递中', done: '已完成' };
    $('phaseText').textContent = map[msg.phase] || msg.phase;
    if (msg.phase === 'review' || msg.phase === 'done' || msg.phase === 'idle') { setRunning(false); $('progText').textContent = ''; }
  }
  if (msg.type === 'SCREENED') renderReview(msg.screened);
});

// 打开/重开侧边栏时向后台要当前状态（SW 重启后由后台从 storage 惰性恢复）
chrome.runtime.sendMessage({ type: 'GET_STATE' }, (st) => {
  if (chrome.runtime.lastError) { chrome.runtime.lastError; return; }
  if (!st) return;
  if (st.phase && st.phase !== 'idle') {
    const map = { collecting: '收集中', screening: 'AI筛选中', review: '待审核', delivering: '投递中', done: '已完成' };
    $('phaseText').textContent = map[st.phase] || st.phase;
    if (st.phase === 'collecting' || st.phase === 'screening' || st.phase === 'delivering') setRunning(true);
  }
  if (st.screened && st.screened.length) renderReview(st.screened);
});

function addLog(text, level) {
  level = level || 'info';
  const now = new Date();
  const t = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  const el = document.createElement('div');
  el.className = 'log-item ' + level;
  el.innerHTML = '<span class="log-time">[' + t + ']</span>' + esc(text);
  $('log').appendChild(el);
  $('log').scrollTop = $('log').scrollHeight;
}
