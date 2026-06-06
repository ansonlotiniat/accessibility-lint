export interface AccessibilityIssue {
  rule: string;
  severity: "minor" | "major" | "critical";
  message: string;
  snippet: string;
}

const INTERACTIVE_TAGS = /<(button|a|input|select|textarea)\b[^>]*>/gi;

export function lintHtmlAccessibility(html: string): AccessibilityIssue[] {
  const issues: AccessibilityIssue[] = [];
  for (const image of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = image[0];
    if (!/\salt\s*=/i.test(tag)) {
      issues.push(issue("img-alt", "critical", "Image is missing alt text.", tag));
    }
  }

  for (const input of html.matchAll(/<input\b[^>]*>/gi)) {
    const tag = input[0];
    const type = getAttribute(tag, "type")?.toLowerCase() ?? "text";
    if (["hidden", "submit", "button"].includes(type)) continue;
    const id = getAttribute(tag, "id");
    const hasAria = /\saria-label\s*=|\saria-labelledby\s*=/i.test(tag);
    const hasLabel = id ? new RegExp(`<label\\b[^>]*for=["']${escapeRegExp(id)}["']`, "i").test(html) : false;
    if (!hasAria && !hasLabel) {
      issues.push(issue("form-label", "critical", "Input has no associated label or accessible name.", tag));
    }
  }

  for (const button of html.matchAll(/<button\b[^>]*>(.*?)<\/button>/gis)) {
    const outer = button[0];
    const text = stripTags(button[1] ?? "").trim();
    if (!text && !/\saria-label\s*=/i.test(outer)) {
      issues.push(issue("button-name", "critical", "Button has no accessible name.", outer));
    }
  }

  for (const headingJump of findHeadingJumps(html)) {
    issues.push(issue("heading-order", "major", `Heading level jumps from h${headingJump.from} to h${headingJump.to}.`, headingJump.snippet));
  }

  for (const interactive of html.matchAll(INTERACTIVE_TAGS)) {
    const tag = interactive[0];
    if (/\sonclick\s*=/i.test(tag) && !/\sonkeydown\s*=|\sonkeyup\s*=|\sonkeypress\s*=/i.test(tag) && !/^<button/i.test(tag)) {
      issues.push(issue("keyboard-access", "major", "Clickable element may not be keyboard accessible.", tag));
    }
  }

  for (const color of html.matchAll(/style=["'][^"']*color\s*:\s*(#[0-9a-f]{3,6})[^"']*background(?:-color)?\s*:\s*(#[0-9a-f]{3,6})[^"']*["']/gi)) {
    const contrast = contrastRatio(color[1]!, color[2]!);
    if (contrast < 4.5) {
      issues.push(issue("color-contrast", "major", `Text contrast ratio ${contrast.toFixed(2)} is below 4.5.`, color[0]));
    }
  }

  return issues;
}

function findHeadingJumps(html: string): Array<{ from: number; to: number; snippet: string }> {
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>/gi)].map((match) => ({
    level: Number(match[1]),
    snippet: match[0]
  }));
  const jumps: Array<{ from: number; to: number; snippet: string }> = [];
  for (let index = 1; index < headings.length; index += 1) {
    const previous = headings[index - 1]!;
    const current = headings[index]!;
    if (current.level > previous.level + 1) {
      jumps.push({ from: previous.level, to: current.level, snippet: current.snippet });
    }
  }
  return jumps;
}

function getAttribute(tag: string, name: string): string | undefined {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']+)["']`, "i"));
  return match?.[1];
}

function stripTags(value: string): string {
  return value.replace(/<[^>]+>/g, "");
}

function issue(rule: string, severity: AccessibilityIssue["severity"], message: string, snippet: string): AccessibilityIssue {
  return { rule, severity, message, snippet: snippet.slice(0, 160) };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function contrastRatio(foreground: string, background: string): number {
  const l1 = luminance(hexToRgb(foreground));
  const l2 = luminance(hexToRgb(background));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized.padEnd(6, "0").slice(0, 6);
  return [Number.parseInt(full.slice(0, 2), 16), Number.parseInt(full.slice(2, 4), 16), Number.parseInt(full.slice(4, 6), 16)];
}

function luminance([r, g, b]: [number, number, number]): number {
  const channels = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}
