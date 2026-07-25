import * as React from "react";

/**
 * Minimal renderer for the portable rich-text document stored in
 * sections.content. It understands a ProseMirror/TipTap-shaped doc
 * (doc > paragraph/heading > text) — enough to display MVP content safely
 * without dangerouslySetInnerHTML. Swap in the real editor's renderer later;
 * the stored shape won't change.
 */
type Node = {
  type: string;
  text?: string;
  content?: Node[];
  attrs?: Record<string, unknown>;
};

export function renderRichText(content: unknown): React.ReactNode {
  const doc = content as Node | null;
  if (!doc || typeof doc !== "object" || !Array.isArray(doc.content)) {
    return <p className="text-[var(--color-sepia-soft)]">—</p>;
  }
  return doc.content.map((node, i) => <RenderNode key={i} node={node} />);
}

function RenderNode({ node }: { node: Node }) {
  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      const Tag = (`h${Math.min(Math.max(level, 1), 4)}`) as React.ElementType;
      return <Tag>{renderChildren(node)}</Tag>;
    }
    case "bulletList":
      return <ul>{renderChildren(node)}</ul>;
    case "orderedList":
      return <ol>{renderChildren(node)}</ol>;
    case "listItem":
      return <li>{renderChildren(node)}</li>;
    case "text":
      return <>{node.text}</>;
    case "paragraph":
    default:
      return <p>{renderChildren(node)}</p>;
  }
}

function renderChildren(node: Node): React.ReactNode {
  if (!node.content) return node.text ?? null;
  return node.content.map((child, i) => <RenderNode key={i} node={child} />);
}
