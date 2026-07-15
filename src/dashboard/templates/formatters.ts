export function fmtCompact(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return m % 1 === 0 ? `${Math.round(m)}m` : `${m.toFixed(1)}m`;
  }
  if (n >= 1_000) {
    const k = n / 1_000;
    return k % 1 === 0 ? `${Math.round(k)}k` : `${k.toFixed(1)}k`;
  }
  return n.toString();
}

export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function fmt(n: number): string {
  return n.toLocaleString("zh-CN");
}

export function fmtCost(n: number): string {
  if (n <= 0) return "$0.00";
  if (n < 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

export function renderTokens(
  input: number,
  cache: number,
  output: number,
  reasoning: number,
): string {
  const totalIn = input + cache;
  const cachePercent = totalIn > 0 ? Math.round((cache / totalIn) * 100) : 0;
  const cacheInfo =
    cache > 0
      ? ` <span class="token-cache">(${cachePercent}% 缓存)<span class="info-icon" title="缓存读取 Token:Provider 从其提示词缓存中读取的输入 Token,而非重新处理。在长对话中,历史上下文(系统提示词、之前的消息、工具输出)会被缓存。这样更快也更便宜(Anthropic 最多可享 90% 折扣)。">?</span></span>`
      : "";

  let html = `<span class="token-in">${fmtCompact(totalIn)} 输入</span>${cacheInfo}`;
  html += ` <span class="token-sep">/</span> <span class="token-out">${fmtCompact(output)} 输出</span>`;
  if (reasoning > 0) {
    html += ` <span class="token-sep">/</span> <span class="token-reasoning">${fmtCompact(reasoning)} 推理</span>`;
  }
  return html;
}
