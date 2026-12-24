'use strict';

const api = window.KuroSkill;
const $ = selector => document.querySelector(selector);
const apps = { claude: 'Claude CLI', zcode: 'ZCode', codex: 'Codex' };
const periods = { short: '5 小时', week: '每周' };
const providers = {
  glm:'GLM Coding Plan', mimo:'MiMo Token Plan', mimoPay:'MiMo',
  deepseek:'DeepSeek', openrouter:'OpenRouter', other:'未适配供应商'
};
const windowsFor = (id, provider) => id === 'claude' && provider === 'mimo' ? { cycle:'本期' } : periods;
const key = 'plan-meter-v1';
let state = { plans: {} };
let editing;
let busy = false;

function element(parent, tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

function stamp(ms) {
  const d = new Date(ms);
  return d.getFullYear() + '/' + (d.getMonth()+1) + '/' + d.getDate() + ' ' +
    d.toTimeString().slice(0,5);
}

function valid(ok) {
  if (!ok) throw new Error('Invalid snapshot');
}

function timestamp(n) {
  valid(Number.isSafeInteger(n) && n > 0 && n < 4102444800000);
  return n;
}

// Reconstruct from known scalar fields only. Never persist the raw file.
function parse(data, stored = false) {
  valid(data.version === 1 && data.plans && typeof data.plans === 'object' && !Array.isArray(data.plans));
  const out = { version: 1, plans: {} };
  if (data.captured != null) {
    out.captured = timestamp(data.captured);
    valid(out.captured <= Date.now() + 60000);
    out.running = {};
    for (const id of Object.keys(apps)) {
      const flag = data.running?.[id];
      if (typeof flag === 'boolean') out.running[id] = flag;
    }
    valid(Object.keys(providers).includes(data.provider));
    out.provider = data.provider;
    out.shared = data.shared === true;
    if (out.shared) valid(out.provider === 'glm' && !data.plans.zcode);
  }
  for (const id of Object.keys(apps)) {
    const record = data.plans[id];
    if (!record) continue;
    if (id === 'claude') valid(out.provider !== 'other' && (stored || out.captured));
    const plan = { at: timestamp(record.at), manual: stored && record.manual === true };
    valid(plan.at <= Date.now() + 60000);
    for (const period of Object.keys(windowsFor(id,out.provider))) {
      const row = record[period];
      if (row == null) continue;
      valid(Number.isFinite(row.left) && row.left >= 0 && row.left <= 100);
      plan[period] = { left: row.left, reset: row.reset == null ? null : timestamp(row.reset) };
    }
    if (id === 'claude' && ['mimoPay','deepseek','openrouter'].includes(out.provider)) {
      valid(!plan.short && !plan.week);
      const {amount,unit} = record.balance;
      valid(Number.isFinite(amount) && Math.abs(amount) < 1e12 && ['CNY','USD','credits'].includes(unit));
      plan.balance = {amount,unit};
    }
    valid(plan.short || plan.week || plan.cycle || plan.balance);
    out.plans[id] = plan;
  }
  valid(out.captured || Object.keys(out.plans).length);
  return out;
}

function render() {
  const cards = $('#cards');
  cards.replaceChildren();
  for (const [id, app] of Object.entries(apps)) {
    if (state.shared && id === 'zcode') continue;
    const card = element(cards,'section','');
    const head = element(card,'div','row');
    element(head,'i','');
    const title = id === 'codex' ? 'ChatGPT' : id === 'claude' ?
      providers[state.provider || 'glm'] : 'GLM Coding Plan';
    element(head,'h2','',title);
    const edit = element(head,'button','','填写');
    edit.hidden = id === 'claude' && ['mimoPay','deepseek','openrouter','other'].includes(state.provider);
    edit.ariaLabel = '填写 ' + app;
    edit.onclick = () => openEditor(id);
    const running = state.running?.[id];
    const route = id === 'claude' ? (state.provider ? 'CC Switch 配置' : '预设') :
      id === 'zcode' ? '内置套餐（预设）' : '订阅';
    const status = flag => flag == null ? '' : flag ? ' · 采集时运行中' : ' · 采集时未检测到';
    element(card,'p','',app + ' · ' + route + status(running));
    if (state.shared && id === 'claude') {
      element(card,'p','','ZCode · 共用此套餐' + status(state.running?.zcode));
    }
    const plan = state.plans[id];
    if (!plan) {
      element(card,'p','',edit.hidden ? '当前没有可用读数' : id === 'codex' ? '导入本地快照或手填剩余比例' : '请按套餐页面填写剩余比例');
      continue;
    }
    if (plan.balance) {
      const line = element(card,'div','row meter','账户余额');
      element(line,'b','',plan.balance.amount + ' ' + plan.balance.unit);
    }
    for (const [period, label] of Object.entries(windowsFor(id,state.provider))) {
      const row = plan[period];
      if (!row) continue;
      const expired = row.reset && row.reset <= Date.now();
      const meter = element(card,'div','meter' + (row.left <= 20 ? ' low' : ''));
      const line = element(meter,'div','row',label + '剩余');
      element(line,'b','',expired ? '待更新' : +row.left.toFixed(2) + '%');
      const track = element(meter,'div','track');
      element(track,'div','').style.width = expired ? '0%' : row.left + '%';
      if (row.reset) element(meter,'time','',(expired ? '已过重置时间 ' : '重置 ') + stamp(row.reset));
    }
    element(card,'p','',(plan.manual ? '手填 ' : '快照 ') + stamp(plan.at) +
      (Date.now() - plan.at > 3600000 ? ' · 超过 1 小时' : ''));
  }
  $('footer span').textContent = state.captured ? '采集 ' + stamp(state.captured) + ' · 非实时' : '本地记录 · 非实时';
}

async function save(next) {
  if (busy) return;
  busy = true;
  try {
    if (next) await api.storage.set(key, next);
    else await api.storage.remove(key);
    state = next || { plans: {} };
    render();
    return true;
  } catch {
    $('#notice').textContent = '保存失败，请检查本地存储权限。';
    return false;
  } finally {
    busy = false;
  }
}

function openEditor(id) {
  editing = id;
  $('dialog h2').textContent = apps[id] + ' · 更新额度';
  $('#fields').replaceChildren();
  for (const [period, label] of Object.entries(windowsFor(id,state.provider))) {
    const row = state.plans[id]?.[period];
    const caption = element($('#fields'),'label','',label + '剩余 %');
    caption.htmlFor = period;
    const line = element($('#fields'),'div','row');
    const value = element(line,'input','');
    Object.assign(value,{ id:period, type:'number', min:0, max:100, step:'any', value:row?.left ?? '' });
    const date = element(line,'input','');
    date.type = 'datetime-local';
    date.id = period + 'Reset';
    date.ariaLabel = label + '重置时间';
    if (row?.reset) {
      const d = new Date(row.reset);
      date.value = new Date(+d - d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    }
  }
  $('dialog').showModal();
}

$('#cancel').onclick = () => $('dialog').close();
$('form').onsubmit = async event => {
  event.preventDefault();
  const plan = { at: Date.now(), manual:true };
  for (const period of Object.keys(windowsFor(editing,state.provider))) {
    const value = $('#' + period);
    const date = $('#' + period + 'Reset');
    if (value.value === '') continue;
    const reset = date.value ? Date.parse(date.value) : null;
    if (reset !== null && !(reset > plan.at && reset < 4102444800000)) {
      date.setCustomValidity('请填写未来的重置时间，或留空');
      date.oninput = () => date.setCustomValidity('');
      date.reportValidity();
      return;
    }
    plan[period] = { left: value.valueAsNumber, reset };
  }
  const plans = { ...state.plans };
  if (plan.short || plan.week || plan.cycle) plans[editing] = plan;
  else delete plans[editing];
  $('#notice').textContent = '';
  await save(Object.keys(plans).length || state.captured ? {...state,version:1,plans} : null);
  $('dialog').close();
};

$('#import').onclick = async () => {
  $('#import').disabled = true;
  try {
    const file = await api.file.pickText({title:'导入额度快照',extensions:['json']});
    if (!file || file.cancelled) return;
    valid(file.content.length <= 16384);
    const incoming = parse(JSON.parse(file.content.replace(/^\uFEFF/,'')));
    const plans = { ...state.plans };
    const newer = incoming.captured && incoming.captured >= (state.captured || 0);
    if (incoming.captured && !newer) {
      $('#notice').textContent = '快照早于已导入的记录。';
      return;
    }
    if (newer && incoming.provider) {
      if (incoming.shared || state.shared) delete plans.zcode;
      // An empty automatic result must never inherit another account’s quota.
      if (!plans.claude?.manual || incoming.provider !== (state.provider || 'glm')) delete plans.claude;
    }
    for (const [id, plan] of Object.entries(incoming.plans)) {
      if (!plans[id] || plan.at > plans[id].at) plans[id] = plan;
    }
    const next = parse({ ...state, ...incoming, plans },true);
    if (await save(next)) $('#notice').textContent = incoming.provider && !incoming.plans.claude ?
      '当前配置没有返回额度。' : '已导入快照，时间以各卡片为准。';
  } catch {
    $('#notice').textContent = '无法导入，请选择有效的额度快照 JSON。';
  } finally {
    $('#import').disabled = false;
  }
};

let clearTimer;
$('#reset').onclick = async () => {
  if (!clearTimer) {
    $('#reset').textContent = '确认清空？';
    clearTimer = setTimeout(cancelClear, 3500);
    return;
  }
  cancelClear();
  if (await save(null)) $('#notice').textContent = '记录已清空';
};
function cancelClear() {
  clearTimeout(clearTimer);
  clearTimer = null;
  $('#reset').textContent = '清空记录';
}

async function start() {
  try {
    await api.ready();
    const saved = await api.storage.get(key);
    if (saved) state = parse(saved,true);
  } catch {
    $('#notice').textContent = '未能读取记录，请确认已在 KuroCat 中授权。';
  }
  render();
  setInterval(() => { if (!$('dialog').open) render(); }, 30000);
}
start();

