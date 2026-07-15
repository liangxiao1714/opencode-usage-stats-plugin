import type {
  CostSummary,
  DailyModelTokens,
  TokenSummary,
} from "../../db/message/message-repo";
import type { DailyTokens } from "../../db/shared-types";
import type { ToolGroupSummary } from "../../db/tool-call/tool-call-repo";
import type { BudgetStatus } from "../services/budget-service";
import type { SessionStats } from "../services/types";
import { renderSessionsFragment } from "./sessions-fragment";
import { DASHBOARD_CSS } from "./styles";

export const CLIENT_SCRIPT = `
    function collectOpenToolGroups() {
      const open = new Set();
      document.querySelectorAll('.tool-group[data-group-key]').forEach((el) => {
        if (el.open) {
          const key = el.getAttribute('data-group-key');
          if (key) open.add(key);
        }
      });
      return open;
    }

    function restoreOpenToolGroups(openKeys) {
      const groups = document.querySelectorAll('.tool-group[data-group-key]');
      let opened = 0;
      groups.forEach((el) => {
        const key = el.getAttribute('data-group-key');
        const shouldOpen = !!key && openKeys.has(key);
        el.open = shouldOpen;
        if (shouldOpen) opened += 1;
      });
    }

    let currentDirFilter = "";

    function attachDirFilter() {
      const el = document.getElementById("dir-filter");
      if (!el) return;
      el.value = currentDirFilter;
      el.addEventListener("change", function() {
        currentDirFilter = el.value;
        refresh();
      });
    }

    async function refresh() {
      const start = performance.now();
      const openToolGroups = collectOpenToolGroups();
      const dirEl = document.getElementById("dir-filter");
      if (dirEl) currentDirFilter = dirEl.value;
      const params = currentDirFilter ? "?dir=" + encodeURIComponent(currentDirFilter) : "";
      try {
        const res = await fetch("/api/stats" + params);
        const html = await res.text();
        document.getElementById("sessions").innerHTML = html;
        attachDirFilter();
        restoreOpenToolGroups(openToolGroups);
        const duration = Math.round(performance.now() - start);
        updateRefreshTiming(duration);
      } catch {
        updateRefreshTiming(null);
      }
    }
    function updateRefreshTiming(ms) {
      const el = document.getElementById("refresh-timing");
      if (ms === null) {
        el.textContent = "失败";
        el.className = "refresh-timing very-slow";
        return;
      }
      el.textContent = \`耗时 \${ms}ms\`;
      if (ms > 1000) {
        el.className = "refresh-timing very-slow";
      } else if (ms > 500) {
        el.className = "refresh-timing slow";
      } else {
        el.className = "refresh-timing";
      }
    }
    setInterval(refresh, 5000);
    attachDirFilter();

    function ordinal(n) {
      const s = ['th','st','nd','rd'];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    }
    function updatePeriodHint() {
      const day = parseInt(document.getElementById('budget-start-day').value, 10) || 1;
      document.getElementById('period-hint').textContent =
        day <= 1 ? '至月底结束' : '至下月 ' + (day - 1) + ' 日结束';
    }

    async function openBudgetModal() {
      const modal = document.getElementById('budget-modal');
      const toggles = modal.querySelectorAll('.day-toggle');

      // Set defaults
      let workDays = 62; // Mon-Fri
      let periodStartDay = 1;
      let amount = '';

      try {
        const res = await fetch('/api/budget');
        if (res.ok) {
          const data = await res.json();
          workDays = data.workDays;
          periodStartDay = data.periodStartDay;
          amount = data.amount;
        }
      } catch {}

      document.getElementById('budget-amount').value = amount;
      document.getElementById('budget-start-day').value = periodStartDay;
      updatePeriodHint();

      toggles.forEach(btn => {
        const bit = parseInt(btn.getAttribute('data-bit'), 10);
        btn.classList.toggle('active', !!((workDays >> bit) & 1));
        btn.onclick = () => btn.classList.toggle('active');
      });

      document.getElementById('budget-error').style.display = 'none';
      document.getElementById('budget-error').textContent = '';
      modal.showModal();
    }

    async function saveBudget() {
      const modal = document.getElementById('budget-modal');
      const amount = parseFloat(document.getElementById('budget-amount').value);
      const periodStartDay = parseInt(document.getElementById('budget-start-day').value, 10);

      if (isNaN(amount) || amount < 0) {
        document.getElementById('budget-amount').focus();
        return;
      }

      let workDays = 0;
      modal.querySelectorAll('.day-toggle.active').forEach(btn => {
        const bit = parseInt(btn.getAttribute('data-bit'), 10);
        workDays |= (1 << bit);
      });

      const errorEl = document.getElementById('budget-error');
      try {
        const res = await fetch('/api/budget', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount, workDays, periodStartDay }),
        });
        if (!res.ok) {
          errorEl.textContent = '保存失败,请重试。';
          errorEl.style.display = 'inline';
          return;
        }
        modal.close();
        refresh();
      } catch {
        errorEl.textContent = '保存失败,请重试。';
        errorEl.style.display = 'inline';
      }
    }`;

export function renderHTML(
  sessions: SessionStats[],
  summary: TokenSummary,
  costSummary: CostSummary,
  daily: DailyTokens[],
  dailyModel: DailyModelTokens[],
  toolGroups: ToolGroupSummary[],
  directories: string[] = [],
  selectedDir?: string,
  dailyCost: DailyTokens[] = [],
  dailyModelCost: DailyModelTokens[] = [],
  budgetStatus: BudgetStatus | null = null,
): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>OpenCode 用量统计</title>
  <style>${DASHBOARD_CSS}</style>
</head>
<body>
  <dialog id="budget-modal">
    <div class="modal-title">预算设置</div>
    <div class="modal-field">
      <label class="modal-label" for="budget-amount">月度预算 ($)</label>
      <input class="modal-input" type="number" id="budget-amount" min="0" step="0.01" placeholder="100.00">
    </div>
    <div class="modal-field">
      <label class="modal-label">工作日</label>
      <div class="day-toggles">
        <button class="day-toggle" data-bit="1">一</button>
        <button class="day-toggle" data-bit="2">二</button>
        <button class="day-toggle" data-bit="3">三</button>
        <button class="day-toggle" data-bit="4">四</button>
        <button class="day-toggle" data-bit="5">五</button>
        <button class="day-toggle" data-bit="6">六</button>
        <button class="day-toggle" data-bit="0">日</button>
      </div>
    </div>
    <div class="modal-field">
      <label class="modal-label">周期</label>
      <div class="period-row">
        <span class="modal-muted">起始日</span>
        <input class="modal-input period-input" type="number" id="budget-start-day" min="1" max="28" value="1" oninput="updatePeriodHint()">
        <span class="modal-muted">(号)</span>
      </div>
      <div class="modal-hint" id="period-hint">至月底结束</div>
    </div>
    <div class="modal-actions">
      <span id="budget-error" style="color:#f0883e;font-size:12px;display:none"></span>
      <button class="btn-cancel" onclick="document.getElementById('budget-modal').close()">取消</button>
      <button class="btn-save" onclick="saveBudget()">保存</button>
    </div>
  </dialog>
  <div class="header">
    <h1>OpenCode 用量统计</h1>
    <div class="refresh-badge">
      <div class="refresh-dot"></div>
      <span>每 5 秒自动刷新</span>
      <span id="refresh-timing" class="refresh-timing"></span>
      <button class="gear-btn" onclick="openBudgetModal()" title="预算设置"><svg width="13" height="13" viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="14" height="12" rx="2"/><path d="M1 5h14"/><rect x="3" y="7.5" width="4" height="2.5" rx="1" fill="currentColor" stroke="none"/></svg>预算</button>
    </div>
  </div>
  <div id="sessions">
    ${renderSessionsFragment(sessions, summary, costSummary, daily, dailyModel, toolGroups, directories, selectedDir, dailyCost, dailyModelCost, budgetStatus)}
  </div>
  <script>${CLIENT_SCRIPT}</script>
</body>
</html>`;
}
