import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";

/**
 * Confluence body.storage (XHTML) を “ざっくり” Markdown にする。
 * 目的：LLMが読みやすいテキストにする（完全変換は狙わない）
 */
export function storageToMarkdown(storage: string): string {
  if (!storage?.trim()) return "";

  // ★ 修正: cheerio 1.1系は { xml: true } が素直
  const $ = cheerio.load(storage, { xml: true });

  // よくあるマクロはプレースホルダ化
  $("ac\\:structured-macro").each((_, el) => {
    const name = $(el).attr("ac:name") ?? "macro";
    if (name === "code") {
      const code = $(el).find("ac\\:plain-text-body").text() || $(el).text();
      $(el).replaceWith(`\n\n\`\`\`\n${code.trim()}\n\`\`\`\n\n`);
      return;
    }
    $(el).replaceWith(`\n\n[macro:${name}]\n\n`);
  });

  // Confluenceリンクカード等（ac:link）
  $("ac\\:link").each((_, el) => {
    const body = $(el).find("ac\\:link-body").text().trim();
    const url = $(el).find("ri\\:url").attr("ri:value") ?? "";
    if (body && url) $(el).replaceWith(`[${body}](${url})`);
    else $(el).replaceWith(body || url || "");
  });

  const root = $.root();
  const md = root
    .children()
    .toArray()
    .map((node) => nodeToMd($, node as AnyNode, { indent: 0, inPre: false }))
    .join("")
    .trim();

  return normalizeMd(md);
}

type Ctx = { indent: number; inPre: boolean };

function nodeToMd($: cheerio.CheerioAPI, node: AnyNode, ctx: Ctx): string {
  if (node.type === "text") {
    const text = (node.data ?? "").replace(/\s+/g, ctx.inPre ? " " : " ");
    return ctx.inPre ? (node.data ?? "") : escapeMd(text);
  }

  if (node.type !== "tag") return "";

  const tag = node.name?.toLowerCase() ?? "";
  const $el = $(node as unknown as Element);

  const childrenMd = () =>
    $el
      .contents()
      .toArray()
      .map((n) => nodeToMd($, n as AnyNode, ctx))
      .join("");

  switch (tag) {
    case "br":
      return "\n";

    case "p": {
      const inner = childrenMd().trim();
      return inner ? `${inner}\n\n` : "";
    }

    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const level = Number(tag.slice(1));
      const inner = childrenMd().trim();
      return inner ? `${"#".repeat(level)} ${inner}\n\n` : "";
    }

    case "strong":
    case "b":
      return `**${childrenMd().trim()}**`;

    case "em":
    case "i":
      return `*${childrenMd().trim()}*`;

    case "code":
      return `\`${childrenMd().trim()}\``;

    case "pre": {
      const inner = $el.text();
      return `\n\n\`\`\`\n${inner.trim()}\n\`\`\`\n\n`;
    }

    case "a": {
      const href = $el.attr("href") ?? "";
      const text = childrenMd().trim() || href;
      return href ? `[${text}](${href})` : text;
    }

    case "ul":
      return listToMd($, $el as cheerio.Cheerio<Element>, { ...ctx, indent: ctx.indent }, false);

    case "ol":
      return listToMd($, $el as cheerio.Cheerio<Element>, { ...ctx, indent: ctx.indent }, true);

    case "blockquote": {
      const inner = childrenMd().trim();
      if (!inner) return "";
      const quoted = inner
        .split("\n")
        .map((l) => `> ${l}`)
        .join("\n");
      return `${quoted}\n\n`;
    }

    case "table": {
      const rows = $el.find("tr").toArray();
      const textRows = rows.map((tr) =>
        $(tr as unknown as Element)
          .find("th,td")
          .toArray()
          .map((c) => $(c as unknown as Element).text().trim())
          .join(" | "),
      );
      const out = textRows.filter(Boolean).join("\n");
      return out ? `\n\n${out}\n\n` : "";
    }

    default:
      return childrenMd();
  }
}

function listToMd(
  $: cheerio.CheerioAPI,
  $list: cheerio.Cheerio<Element>,
  ctx: Ctx,
  ordered: boolean,
): string {
  const items = $list.children("li").toArray();
  if (items.length === 0) return "";

  const indent = "  ".repeat(ctx.indent);
  const lines = items.map((li, idx) => {
    const bullet = ordered ? `${idx + 1}.` : "-";
    const content = $(li as unknown as Element)
      .contents()
      .toArray()
      .map((n) => nodeToMd($, n as AnyNode, { ...ctx, indent: ctx.indent + 1 }))
      .join("")
      .trim();

    const parts = content.split("\n");
    const first = `${indent}${bullet} ${parts[0] ?? ""}`.trimEnd();
    const rest = parts
      .slice(1)
      .map((l) => `${indent}  ${l}`.trimEnd())
      .join("\n");
    return rest ? `${first}\n${rest}` : first;
  });

  return lines.join("\n") + "\n\n";
}

function normalizeMd(md: string): string {
  return md.replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

function escapeMd(s: string): string {
  return s.replace(/[\\`*_{}[\]()>#+.!|-]/g, (m) => `\\${m}`);
}
