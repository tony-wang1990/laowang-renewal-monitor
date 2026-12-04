async function load() {
  const res = await fetch('/api/items');
  const data = await res.json();
  const list = document.getElementById('list');
  const ratesLine = document.getElementById('ratesLine');
  ratesLine.textContent = data.ratesAvailable
    ? `汇率已更新（基准 USD，更新于 ${new Date(data.ratesUpdatedAt).toLocaleString()}），金额同时换算为 ${data.baseCurrency}`
    : '汇率暂不可用（离线），仅显示原始币种金额';
  const items = data.items || [];
  const soon = items.filter((i) => i.daysLeft !== null && i.daysLeft >= 0 && i.daysLeft <= 30).length;
  const expired = items.filter((i) => i.status === 'expired').length;
  document.getElementById('summary').textContent =
    `共 ${items.length} 项 · 30 天内到期 ${soon} 项 · 已过期 ${expired} 项`;
  if (!items.length) {
    list.innerHTML = '<p>暂无到期项，先添加一条试试。</p>';
    return;
  }
  const typeName = { vps: 'VPS', subscription: '订阅', card: '卡', domain: '域名', other: '其他' };
  list.innerHTML = '';
  for (const it of items) {
    const div = document.createElement('div');
    div.className = 'item ' + it.status;
    const count = it.daysLeft === null ? '日期无效'
      : it.daysLeft < 0 ? `已过期 ${-it.daysLeft} 天`
      : it.daysLeft === 0 ? '今天到期'
      : `剩 ${it.daysLeft} 天`;
    const cost = it.cost !== null && it.cost !== undefined
      ? `${it.cost} ${it.currency}` + (it.costBase !== null && it.costBase !== undefined ? ` ≈ ${it.costBase} ${it.baseCurrency}` : '')
      : '—';
    div.innerHTML = `<div><div class="name">${escapeHtml(it.name)}<span class="badge">${typeName[it.type] || it.type}</span></div>
      <div class="meta">到期 ${it.expiry}${it.provider ? ' · ' + escapeHtml(it.provider) : ''}${it.cycle ? ' · ' + escapeHtml(it.cycle) : ''} · 费用 ${cost}${it.notes ? '<br>' + escapeHtml(it.notes) : ''}</div></div>
      <div style="display:flex;align-items:center;gap:10px"><span class="count">${count}</span>
      <button class="del" data-id="${it.id}">删除</button></div>`;
    list.appendChild(div);
  }
  list.querySelectorAll('.del').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('确定删除这一项？')) return;
      await fetch('/api/items/' + b.dataset.id, { method: 'DELETE' });
      load();
    });
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  const res = await fetch('/api/items', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert('添加失败：' + (err.error || res.status));
    return;
  }
  e.target.reset();
  load();
});

async function loadRemind() {
  const res = await fetch('/api/reminders/status');
  const d = await res.json();
  document.getElementById('remindLine').textContent =
    `邮件提醒：${d.configured.email ? '已配置' : '未配置'} · Telegram 提醒：${d.configured.telegram ? '已配置' : '未配置'} · 提醒窗口：${d.remindDays.join(' / ')} 天前`;
}
document.getElementById('checkBtn').addEventListener('click', async () => {
  const res = await fetch('/api/reminders/check', { method: 'POST' });
  const d = await res.json();
  document.getElementById('checkOut').textContent = JSON.stringify(d, null, 2);
});

load();
loadRemind();
