/* ============================================
   美业客户回访提醒表 — 核心逻辑脚本
   模块：回访规则管理 + 客户回访管理
   ============================================ */

// ============================================
// 零、常量 & 存储 Key
// ============================================

const STORAGE_RULES   = 'beauty_followup_rules';   // 回访规则
const STORAGE_CLIENTS = 'beauty_followup_clients'; // 客户数据

// ============================================
// 未来扩展预留（不实现功能，仅占位）
// ============================================
// TODO: 导出 Excel
// TODO: 导入 Excel
// TODO: 微信提醒
// TODO: 短信提醒
// TODO: 客户标签
// TODO: 客户等级
// TODO: 补色提醒
// TODO: 会员系统

// ============================================
// 一、回访规则模块
// ============================================

/** 系统默认回访规则 */
const DEFAULT_RULES = [
  { id: 'eyebrow',     name: '纹眉',     defaultFollowUpDays: 7,  enabled: true },
  { id: 'eyeline',     name: '美瞳线',   defaultFollowUpDays: 7,  enabled: true },
  { id: 'correction',  name: '改眉',     defaultFollowUpDays: 7,  enabled: true },
  { id: 'wash',        name: '洗眉',     defaultFollowUpDays: 3,  enabled: true },
  { id: 'lip',         name: '唇部项目', defaultFollowUpDays: 3,  enabled: true },
  { id: 'touchup',     name: '补色',     defaultFollowUpDays: 30, enabled: true },
  { id: 'other',       name: '其他',     defaultFollowUpDays: 7,  enabled: true },
];

/** 从 localStorage 加载规则，首次使用写入默认规则 */
function loadRules() {
  try {
    const raw = localStorage.getItem(STORAGE_RULES);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch (e) { /* 数据损坏时回退到默认 */ }
  saveRules(DEFAULT_RULES);
  return JSON.parse(JSON.stringify(DEFAULT_RULES));
}

function saveRules(rules) {
  localStorage.setItem(STORAGE_RULES, JSON.stringify(rules));
}

/** 获取已启用的规则列表（用于下拉菜单） */
function getEnabledRules() {
  return rules.filter(r => r.enabled);
}

/** 根据项目ID获取默认回访天数 */
function getDefaultDays(projectId) {
  const rule = rules.find(r => r.id === projectId);
  return rule ? rule.defaultFollowUpDays : 7;
}

/** 根据项目ID获取项目名称 */
function getProjectName(projectId) {
  const rule = rules.find(r => r.id === projectId);
  return rule ? rule.name : projectId;
}

// ============================================
// 二、客户数据模块
// ============================================

/** 默认示例数据（首次打开时自动加载） */
function generateDemoClients() {
  const today = todayStr();
  // 动态生成示例，确保状态覆盖全面
  const d = new Date();
  const daysAgo = (n) => { const r = new Date(d); r.setDate(r.getDate() - n); return fmtDate(r); };
  const daysAhead = (n) => { const r = new Date(d); r.setDate(r.getDate() + n); return fmtDate(r); };

  return [
    {
      id: 1001, customerName: '张雅琳', phone: '138****6789',
      serviceProjectId: 'eyebrow', serviceProjectName: '纹眉',
      serviceDate: daysAgo(9), followUpDays: 7,
      isCustomFollowUpDays: false,
      nextFollowUpDate: daysAgo(2), // 已逾期 2 天
      isCompleted: false, completedAt: null,
      remark: '左右眉形不对称，需重点关注恢复情况',
      createdAt: daysAgo(9), updatedAt: daysAgo(9),
    },
    {
      id: 1002, customerName: '陈思琪', phone: '159****8901',
      serviceProjectId: 'eyeline', serviceProjectName: '美瞳线',
      serviceDate: daysAgo(7), followUpDays: 7,
      isCustomFollowUpDays: false,
      nextFollowUpDate: today, // 今日回访
      isCompleted: false, completedAt: null,
      remark: '',
      createdAt: daysAgo(7), updatedAt: daysAgo(7),
    },
    {
      id: 1003, customerName: '王美琳', phone: '186****1234',
      serviceProjectId: 'correction', serviceProjectName: '改眉',
      serviceDate: daysAgo(5), followUpDays: 15,
      isCustomFollowUpDays: true, // 自定义了15天（默认7天）
      nextFollowUpDate: daysAhead(10), // 未到时间
      isCompleted: false, completedAt: null,
      remark: '第二次改眉，颜色偏深，需要更长时间观察',
      createdAt: daysAgo(5), updatedAt: daysAgo(5),
    },
    {
      id: 1004, customerName: '李心怡', phone: '177****5678',
      serviceProjectId: 'wash', serviceProjectName: '洗眉',
      serviceDate: daysAgo(20), followUpDays: 3,
      isCustomFollowUpDays: false,
      nextFollowUpDate: daysAgo(17), // 已逾期较久
      isCompleted: false, completedAt: null,
      remark: '激光洗眉后皮肤泛红，需持续跟踪',
      createdAt: daysAgo(20), updatedAt: daysAgo(20),
    },
    {
      id: 1005, customerName: '赵晓萌', phone: '133****9012',
      serviceProjectId: 'eyebrow', serviceProjectName: '纹眉',
      serviceDate: daysAgo(30), followUpDays: 7,
      isCustomFollowUpDays: false,
      nextFollowUpDate: daysAgo(23),
      isCompleted: true, completedAt: daysAgo(23), // 已完成
      remark: '回访时已补色，恢复良好',
      createdAt: daysAgo(30), updatedAt: daysAgo(23),
    },
  ];
}

function loadClients() {
  try {
    const raw = localStorage.getItem(STORAGE_CLIENTS);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch (e) { /* ignore */ }
  const demo = generateDemoClients();
  saveClients(demo);
  return demo;
}

function saveClients(clients) {
  localStorage.setItem(STORAGE_CLIENTS, JSON.stringify(clients));
}

// ============================================
// 三、工具函数
// ============================================

/** 获取今天的日期字符串 YYYY-MM-DD */
function todayStr() {
  return fmtDate(new Date());
}

/** Date → YYYY-MM-DD */
function fmtDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** YYYY-MM-DD → 中文显示 */
function prettyDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-');
  return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}

/** 计算回访日期：服务日期 + 天数 = 回访日期 */
function calcFollowUpDate(serviceDate, days) {
  const d = new Date(serviceDate);
  d.setDate(d.getDate() + days);
  return fmtDate(d);
}

/** 自动判断回访状态（不依赖存储字段，每次实时计算，保证准确） */
function computeStatus(client) {
  if (client.isCompleted) return 'done';
  const today = todayStr();
  if (client.nextFollowUpDate < today) return 'overdue';
  if (client.nextFollowUpDate === today) return 'today';
  return 'upcoming';
}

/** 状态 → 显示文本 / CSS类 / 行类 */
function statusMeta(status) {
  const map = {
    overdue:  { text: '已逾期',   tagCls: 'status-overdue',  rowCls: 'row-overdue' },
    today:    { text: '今日回访', tagCls: 'status-today',    rowCls: 'row-today' },
    upcoming: { text: '未到时间', tagCls: 'status-upcoming', rowCls: 'row-upcoming' },
    done:     { text: '已完成',   tagCls: 'status-done',     rowCls: 'row-done' },
  };
  return map[status] || { text: status, tagCls: '', rowCls: '' };
}

/** HTML 转义（防 XSS） */
function esc(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/** 生成唯一ID（时间戳 + 随机数） */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ============================================
// 四、全局状态
// ============================================

let rules = loadRules();
let clients = loadClients();

// 筛选状态
let currentStatusFilter  = 'all';   // all | today | overdue | upcoming | done
let currentProjectFilter = 'all';   // all | projectId

// 待删除的客户ID（弹窗用）
let pendingDeleteId = null;

// ============================================
// 五、回访规则 UI 渲染
// ============================================

/** 渲染规则管理面板 */
function renderRulePanel() {
  const container = document.getElementById('ruleList');
  if (!container) return;

  container.innerHTML = rules.map(r => `
    <div class="rule-item ${r.enabled ? '' : 'disabled'}">
      <span class="rule-name">${esc(r.name)}</span>
      <span class="rule-days">${r.defaultFollowUpDays}天</span>
      <button class="btn-icon" title="编辑" onclick="editRule('${r.id}')">✎</button>
      <button class="btn-icon btn-toggle ${r.enabled ? '' : 'off'}"
              title="${r.enabled ? '停用' : '启用'}"
              onclick="toggleRule('${r.id}')">
        ${r.enabled ? '👁' : '🚫'}
      </button>
    </div>
  `).join('');
}

/** 切换规则面板显隐 */
function toggleRulePanel() {
  const panel = document.getElementById('rulePanel');
  if (panel) {
    const isHidden = panel.style.display === 'none';
    panel.style.display = isHidden ? 'block' : 'none';
    if (isHidden) renderRulePanel();
  }
}

/** 新增项目规则 */
function addRule() {
  const nameInput = document.getElementById('newRuleName');
  const daysInput = document.getElementById('newRuleDays');
  const name = nameInput.value.trim();
  const days = parseInt(daysInput.value);

  // == 边界：名称为空 ==
  if (!name) {
    showToast('请输入项目名称', 'error');
    return;
  }
  // == 边界：天数无效 ==
  if (isNaN(days) || days < 0) {
    showToast('请输入有效的回访天数（≥0）', 'error');
    return;
  }
  // == 边界：名称重复 ==
  if (rules.some(r => r.name === name)) {
    showToast('该项目名称已存在', 'error');
    return;
  }

  const id = 'custom_' + generateId();
  rules.push({
    id,
    name,
    defaultFollowUpDays: days,
    enabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  saveRules(rules);
  nameInput.value = '';
  daysInput.value = '7';
  renderRulePanel();
  renderProjectSelects(); // 刷新下拉菜单
  renderProjectFilters(); // 刷新项目筛选按钮
  showToast(`已添加项目：${name}`);
}

/** 编辑项目规则（简易实现：弹窗修改） */
function editRule(ruleId) {
  const rule = rules.find(r => r.id === ruleId);
  if (!rule) return;

  const newName = prompt('修改项目名称：', rule.name);
  if (newName === null) return; // 取消
  if (!newName.trim()) { showToast('项目名称不能为空', 'error'); return; }

  const newDays = prompt('修改默认回访天数：', rule.defaultFollowUpDays);
  if (newDays === null) return;
  const days = parseInt(newDays);
  if (isNaN(days) || days < 0) { showToast('请输入有效的天数（≥0）', 'error'); return; }

  rule.name = newName.trim();
  rule.defaultFollowUpDays = days;
  rule.updatedAt = new Date().toISOString();
  saveRules(rules);
  renderRulePanel();
  renderProjectSelects();
  renderProjectFilters();
  showToast('规则已更新');
}

/** 启用/停用项目规则 */
function toggleRule(ruleId) {
  const rule = rules.find(r => r.id === ruleId);
  if (!rule) return;
  rule.enabled = !rule.enabled;
  rule.updatedAt = new Date().toISOString();
  saveRules(rules);
  renderRulePanel();
  renderProjectSelects();
  renderProjectFilters();
  showToast(rule.enabled ? `已启用：${rule.name}` : `已停用：${rule.name}`);
}

/** 刷新所有 <select> 中的项目选项 */
function renderProjectSelects() {
  const enabled = getEnabledRules();
  const optionsHTML = enabled.map(r =>
    `<option value="${r.id}" data-days="${r.defaultFollowUpDays}">${esc(r.name)}（默认 ${r.defaultFollowUpDays} 天）</option>`
  ).join('');

  // 新增表单中的项目下拉
  const select = document.getElementById('inputProject');
  if (select) {
    select.innerHTML = `<option value="">请选择服务项目</option>${optionsHTML}`;
  }
}

/** 渲染项目筛选按钮 */
function renderProjectFilters() {
  const container = document.getElementById('projectFilters');
  if (!container) return;

  const enabled = getEnabledRules();
  let html = `<button class="btn btn-outline btn-sm ${currentProjectFilter === 'all' ? 'active' : ''}"
                data-filter="all" onclick="applyProjectFilter('all', this)">全部项目</button>`;
  enabled.forEach(r => {
    const active = currentProjectFilter === r.id ? 'active' : '';
    html += `<button class="btn btn-outline btn-sm ${active}"
                data-filter="${r.id}" onclick="applyProjectFilter('${r.id}', this)">${esc(r.name)}</button>`;
  });
  container.innerHTML = html;
}

// ============================================
// 六、客户表单逻辑
// ============================================

/**
 * 项目切换时的逻辑：
 * - 如果当前客户 isCustomFollowUpDays = false → 自动更新为新项目默认天数
 * - 如果 isCustomFollowUpDays = true → 弹窗确认是否覆盖
 */
function onProjectChange() {
  const select = document.getElementById('inputProject');
  const daysInput = document.getElementById('inputDays');
  const editId = document.getElementById('editId').value;
  const selectedOption = select.options[select.selectedIndex];

  if (!select.value) {
    daysInput.value = '';
    updateCalcDate();
    return;
  }

  const defaultDays = parseInt(selectedOption.dataset.days) || 7;

  // 编辑模式下检查是否为自定义天数
  if (editId) {
    const client = clients.find(c => String(c.id) === editId);
    if (client && client.isCustomFollowUpDays) {
      // 弹窗确认
      const useDefault = confirm(
        `该客户已使用自定义回访天数（${client.followUpDays} 天）。\n\n` +
        `是否使用「${selectedOption.text}」的默认回访规则（${defaultDays} 天）？\n\n` +
        `【确定】使用默认规则\n【取消】保持当前天数`
      );
      if (useDefault) {
        daysInput.value = defaultDays;
        // 注意：此时不清除 isCustomFollowUpDays 标记，保存时统一处理
      }
      // 取消则保持原值不变（daysInput 不清空）
      updateCalcDate();
      return;
    }
  }

  // 默认行为：自动填充规则天数
  daysInput.value = defaultDays;
  updateCalcDate();
}

/** 实时计算并显示回访日期 */
function updateCalcDate() {
  const serviceDate = document.getElementById('inputDate').value;
  const days = parseInt(document.getElementById('inputDays').value);
  const display = document.getElementById('calcDate');
  const hint = document.getElementById('daysHint');

  if (!serviceDate || isNaN(days)) {
    display.textContent = '—';
    hint.textContent = '';
    return;
  }

  const followDate = calcFollowUpDate(serviceDate, days);
  display.textContent = prettyDate(followDate);

  // 显示是否自定义
  const editId = document.getElementById('editId').value;
  if (editId) {
    const client = clients.find(c => String(c.id) === editId);
    if (client && client.isCustomFollowUpDays) {
      hint.textContent = '⚠️ 已覆盖默认规则，使用自定义天数';
    } else {
      hint.textContent = '';
    }
  }
}

// 监听日期和天数的实时变化
document.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('inputDate');
  const daysInput = document.getElementById('inputDays');
  if (dateInput) dateInput.addEventListener('input', updateCalcDate);
  if (daysInput) daysInput.addEventListener('input', updateCalcDate);
});

// ============================================
// 七、客户增删改查
// ============================================

/** 新增或编辑客户 */
function addOrUpdateClient() {
  // == 读取表单 ==
  const name      = document.getElementById('inputName').value.trim();
  const phone     = document.getElementById('inputPhone').value.trim();
  const projectId = document.getElementById('inputProject').value;
  const serviceDate = document.getElementById('inputDate').value;
  const days      = parseInt(document.getElementById('inputDays').value);
  const remark    = document.getElementById('inputRemark').value.trim();
  const editId    = document.getElementById('editId').value;

  // == 边界1：姓名为空 → 禁止保存 ==
  if (!name) {
    showToast('请输入客户姓名', 'error');
    document.getElementById('inputName').focus();
    return;
  }

  // == 边界2：服务日期为空 → 禁止保存 ==
  if (!serviceDate) {
    showToast('请选择服务日期', 'error');
    document.getElementById('inputDate').focus();
    return;
  }

  // == 边界3：回访天数为空 → 使用项目默认值 ==
  let followUpDays = days;
  if (isNaN(followUpDays)) {
    followUpDays = getDefaultDays(projectId) || 7;
    document.getElementById('inputDays').value = followUpDays;
  }

  // == 边界4：回访天数 < 0 → 禁止保存 ==
  if (followUpDays < 0) {
    showToast('回访天数不能小于 0', 'error');
    document.getElementById('inputDays').focus();
    return;
  }
  // 天数 = 0 允许（当天回访）

  // == 边界5：服务日期晚于今天 → 提示但允许保存 ==
  if (serviceDate > todayStr()) {
    showToast('⚠️ 服务日期晚于当前日期，请确认是否正确', 'warning');
    // 不阻止保存，仅提示
  }

  // == 边界6：手机号重复 → 提示但允许保存 ==
  const duplicatePhone = clients.filter(c => {
    if (editId && String(c.id) === editId) return false; // 排除自身
    return c.phone && phone && c.phone === phone;
  });
  if (duplicatePhone.length > 0) {
    showToast('📱 发现相同手机号记录，可能为老客户复购', 'warning');
  }

  // == 计算回访日期 ==
  const nextFollowUpDate = calcFollowUpDate(serviceDate, followUpDays);
  const now = new Date().toISOString();

  // 计算默认天数，判断是否覆盖
  const defaultDays = getDefaultDays(projectId);
  const isCustom = (followUpDays !== defaultDays);

  if (editId) {
    // ===== 编辑模式 =====
    const idx = clients.findIndex(c => String(c.id) === editId);
    if (idx < 0) { showToast('未找到该客户记录', 'error'); return; }

    clients[idx].customerName      = name;
    clients[idx].phone             = phone;
    clients[idx].serviceProjectId  = projectId;
    clients[idx].serviceProjectName = getProjectName(projectId);
    clients[idx].serviceDate       = serviceDate;
    clients[idx].followUpDays      = followUpDays;
    clients[idx].isCustomFollowUpDays = isCustom;
    clients[idx].nextFollowUpDate  = nextFollowUpDate;
    clients[idx].remark            = remark;
    clients[idx].updatedAt         = now;
    // 注意：编辑后重置完成状态（因为回访信息变了）
    if (clients[idx].isCompleted) {
      clients[idx].isCompleted = false;
      clients[idx].completedAt = null;
    }
    saveClients(clients);
    clearForm();
    renderAll();
    showToast('✅ 客户信息已更新');
  } else {
    // ===== 新增模式 =====
    const newClient = {
      id: generateId(),
      customerName: name,
      phone,
      serviceProjectId: projectId,
      serviceProjectName: getProjectName(projectId),
      serviceDate,
      followUpDays,
      isCustomFollowUpDays: isCustom,
      nextFollowUpDate,
      isCompleted: false,
      completedAt: null,
      remark,
      createdAt: now,
      updatedAt: now,
    };
    clients.push(newClient);
    saveClients(clients);
    clearForm();
    renderAll();
    showToast('✅ 客户已添加');
  }
}

/** 编辑客户：回填表单 */
function editClient(clientId) {
  const client = clients.find(c => String(c.id) === String(clientId));
  if (!client) return;

  document.getElementById('editId').value    = client.id;
  document.getElementById('inputName').value  = client.customerName;
  document.getElementById('inputPhone').value = client.phone;
  document.getElementById('inputProject').value = client.serviceProjectId;
  document.getElementById('inputDate').value  = client.serviceDate;
  document.getElementById('inputDays').value  = client.followUpDays;
  document.getElementById('inputRemark').value = client.remark || '';

  // 切换 UI 为编辑模式
  document.getElementById('formTitle').textContent = '✎ 编辑客户信息';
  document.getElementById('btnSubmit').textContent = '💾 保存修改';
  document.getElementById('btnCancelEdit').style.display = 'inline-flex';

  updateCalcDate();

  // 滚动到表单
  document.getElementById('formCard').scrollIntoView({ behavior: 'smooth' });
}

/** 取消编辑，清空表单 */
function cancelEdit() {
  clearForm();
  showToast('已取消编辑');
}

/** 清空表单 */
function clearForm() {
  document.getElementById('editId').value       = '';
  document.getElementById('inputName').value     = '';
  document.getElementById('inputPhone').value    = '';
  document.getElementById('inputProject').value  = '';
  document.getElementById('inputDate').value     = '';
  document.getElementById('inputDays').value     = '';
  document.getElementById('inputRemark').value   = '';
  document.getElementById('calcDate').textContent = '—';
  document.getElementById('daysHint').textContent = '';

  document.getElementById('formTitle').textContent     = '📋 新增客户信息';
  document.getElementById('btnSubmit').textContent     = '➕ 添加客户';
  document.getElementById('btnCancelEdit').style.display = 'none';
}

// ============================================
// 八、回访完成 & 删除
// ============================================

/** 标记已回访 */
function markDone(clientId) {
  const client = clients.find(c => String(c.id) === String(clientId));
  if (!client) return;
  client.isCompleted = true;
  client.completedAt = new Date().toISOString();
  client.updatedAt = new Date().toISOString();
  saveClients(clients);
  renderAll();
  showToast('✅ 已标记为完成回访');
}

/** 取消完成，恢复自动状态计算 */
function undoDone(clientId) {
  const client = clients.find(c => String(c.id) === String(clientId));
  if (!client) return;
  client.isCompleted = false;
  client.completedAt = null;
  client.updatedAt = new Date().toISOString();
  saveClients(clients);
  renderAll();
  showToast('↩️ 已取消完成，恢复自动状态');
}

/** 弹出删除确认弹窗 */
function confirmDelete(clientId) {
  pendingDeleteId = clientId;
  const client = clients.find(c => String(c.id) === String(clientId));
  if (client) {
    document.getElementById('deleteModalMsg').textContent =
      `确定要删除客户「${client.customerName}」的记录吗？此操作不可撤销。`;
  }
  document.getElementById('deleteModal').style.display = 'flex';
  document.getElementById('btnConfirmDelete').onclick = executeDelete;
}

/** 执行删除 */
function executeDelete() {
  if (!pendingDeleteId) return;
  clients = clients.filter(c => String(c.id) !== String(pendingDeleteId));
  pendingDeleteId = null;
  saveClients(clients);
  closeDeleteModal();
  renderAll();
  showToast('🗑️ 客户记录已删除');
}

function closeDeleteModal() {
  document.getElementById('deleteModal').style.display = 'none';
  pendingDeleteId = null;
}

// ============================================
// 九、筛选 & 搜索
// ============================================

function applyStatusFilter(filter, btn) {
  currentStatusFilter = filter;
  document.querySelectorAll('#statusFilters .btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderAll();
}

function applyProjectFilter(filter, btn) {
  currentProjectFilter = filter;
  document.querySelectorAll('#projectFilters .btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderAll();
}

function getFilteredClients() {
  const searchTerm = document.getElementById('searchInput')?.value.trim().toLowerCase() || '';

  return clients.filter(c => {
    // 状态筛选
    if (currentStatusFilter !== 'all') {
      const status = computeStatus(c);
      if (status !== currentStatusFilter) return false;
    }
    // 项目筛选
    if (currentProjectFilter !== 'all') {
      if (c.serviceProjectId !== currentProjectFilter) return false;
    }
    // 搜索：支持姓名、手机号、项目名、备注（模糊匹配）
    if (searchTerm) {
      const haystack = [
        c.customerName,
        c.phone,
        c.serviceProjectName,
        c.remark,
      ].join(' ').toLowerCase();
      if (!haystack.includes(searchTerm)) return false;
    }
    return true;
  });
}

// ============================================
// 十、渲染总控
// ============================================

function renderAll() {
  renderStats();
  renderTable();
}

/** 渲染顶部统计卡片 */
function renderStats() {
  const total   = clients.length;
  let todayCount = 0, overdueCount = 0, doneCount = 0;

  clients.forEach(c => {
    const st = computeStatus(c);
    if (st === 'today') todayCount++;
    if (st === 'overdue') overdueCount++;
    if (st === 'done') doneCount++;
  });

  const container = document.getElementById('statsSection');
  if (container) {
    container.innerHTML = `
      <div class="stat-card card-total">
        <div class="stat-number">${total}</div>
        <div class="stat-label">总客户数</div>
      </div>
      <div class="stat-card card-today">
        <div class="stat-number">${todayCount}</div>
        <div class="stat-label">今日待回访</div>
      </div>
      <div class="stat-card card-overdue">
        <div class="stat-number">${overdueCount}</div>
        <div class="stat-label">逾期未回访</div>
      </div>
      <div class="stat-card card-done">
        <div class="stat-number">${doneCount}</div>
        <div class="stat-label">已完成回访</div>
      </div>
    `;
  }
}

/** 渲染客户列表表格 */
function renderTable() {
  const filtered = getFilteredClients();

  // 排序：已逾期 → 今日 → 未到时间 → 已完成（按状态优先级）
  const order = { overdue: 0, today: 1, upcoming: 2, done: 3 };
  filtered.sort((a, b) => {
    const oa = order[computeStatus(a)] ?? 99;
    const ob = order[computeStatus(b)] ?? 99;
    if (oa !== ob) return oa - ob;
    // 同状态按回访日期排序
    return (a.nextFollowUpDate || '').localeCompare(b.nextFollowUpDate || '');
  });

  // 更新计数
  const countEl = document.getElementById('listCount');
  if (countEl) countEl.textContent = `${filtered.length} 条记录`;

  const tbody = document.getElementById('tableBody');
  const empty = document.getElementById('emptyState');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = filtered.map(c => {
    const status = computeStatus(c);
    const meta = statusMeta(status);
    return `
      <tr class="${meta.rowCls}">
        <td><strong>${esc(c.customerName)}</strong></td>
        <td>${esc(c.phone || '-')}</td>
        <td>${esc(c.serviceProjectName)}</td>
        <td>${prettyDate(c.serviceDate)}</td>
        <td>${c.followUpDays} 天${c.isCustomFollowUpDays ? ' *' : ''}</td>
        <td>${prettyDate(c.nextFollowUpDate)}</td>
        <td><span class="status-tag ${meta.tagCls}">${meta.text}</span></td>
        <td>${esc(c.remark || '-')}</td>
        <td>
          <div class="action-btns">
            ${c.isCompleted
              ? `<button class="btn btn-xs btn-undo" onclick="undoDone('${c.id}')">↩ 取消完成</button>`
              : `<button class="btn btn-xs btn-done" onclick="markDone('${c.id}')">✔ 标记已回访</button>`
            }
            <button class="btn btn-xs btn-outline" onclick="editClient('${c.id}')">✎ 编辑</button>
            <button class="btn btn-xs btn-danger" onclick="confirmDelete('${c.id}')">✕ 删除</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ============================================
// 十一、Toast 提示
// ============================================

let toastTimer = null;
function showToast(msg, type = '') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'toast ' + type;
  el.style.display = 'block';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2500);
}

// ============================================
// 十二、示例数据重置
// ============================================

function resetToDemo() {
  if (!confirm('确定要加载示例数据吗？当前所有客户数据将被覆盖。')) return;
  clients = generateDemoClients();
  saveClients(clients);
  clearForm();
  currentStatusFilter = 'all';
  currentProjectFilter = 'all';
  // 重置筛选按钮
  document.querySelectorAll('#statusFilters .btn, #projectFilters .btn').forEach(b => b.classList.remove('active'));
  const allBtns = document.querySelectorAll('#statusFilters [data-filter="all"], #projectFilters [data-filter="all"]');
  allBtns.forEach(b => b.classList.add('active'));
  document.getElementById('searchInput').value = '';
  renderAll();
  showToast('📋 示例数据已加载');
}

// ============================================
// 十三、页面初始化
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // 初始化项目下拉菜单
  renderProjectSelects();
  // 初始化项目筛选按钮
  renderProjectFilters();
  // 初始化规则面板
  renderRulePanel();
  // 设置默认日期为今天
  const dateInput = document.getElementById('inputDate');
  if (dateInput) dateInput.value = todayStr();
  // 渲染统计和列表
  renderAll();
});
