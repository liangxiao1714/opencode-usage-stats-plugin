import { describe, expect, test } from "bun:test";
import { renderHTML } from "../../../src/dashboard/templates/page-template";

describe("renderHTML", () => {
  const summary = { today: 0, thisWeek: 0, thisMonth: 0, lastMonth: 0 };
  const costSummary = { today: 0, thisWeek: 0, thisMonth: 0, lastMonth: 0 };

  test("returns full HTML document with doctype", () => {
    const html = renderHTML([], summary, costSummary, [], [], []);
    expect(html).toMatch(/^<!DOCTYPE html>/);
    expect(html).toContain("<html");
    expect(html).toContain("</html>");
  });

  test("includes page title", () => {
    const html = renderHTML([], summary, costSummary, [], [], []);
    expect(html).toContain("<title>OpenCode 用量统计</title>");
  });

  test("includes CSS styles", () => {
    const html = renderHTML([], summary, costSummary, [], [], []);
    expect(html).toContain("<style>");
    expect(html).toContain("session-card");
  });

  test("includes client-side refresh script", () => {
    const html = renderHTML([], summary, costSummary, [], [], []);
    expect(html).toContain("<script>");
    expect(html).toContain("setInterval(refresh, 5000)");
  });

  test("includes auto-refresh badge", () => {
    const html = renderHTML([], summary, costSummary, [], [], []);
    expect(html).toContain("每 5 秒自动刷新");
    expect(html).toContain("refresh-dot");
  });

  test("includes gear button in header", () => {
    const html = renderHTML([], summary, costSummary, [], [], []);
    expect(html).toContain("gear-btn");
    expect(html).toContain("budget-modal");
  });

  test("includes day toggle buttons with German labels", () => {
    const html = renderHTML([], summary, costSummary, [], [], []);
    expect(html).toContain("day-toggle");
    expect(html).toContain(">一<");
    expect(html).toContain(">二<");
    expect(html).toContain(">三<");
    expect(html).toContain(">四<");
    expect(html).toContain(">五<");
    expect(html).toContain(">六<");
    expect(html).toContain(">日<");
  });
});
