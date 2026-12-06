import { AlignmentType, Document, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } from "docx";
import { isSceneBreak, parseInline } from "./inline";

/** Manuscript paragraphs: *italic* / **bold** become real formatting, scene breaks are centered. */
function paras(text: string, indent = false): Paragraph[] {
  return text
    .split(/\n\s*\n|\r?\n/)
    .filter((t) => t.trim())
    .map((t) =>
      isSceneBreak(t)
        ? new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("*  *  *")] })
        : new Paragraph({
            children: parseInline(t.trim()).map((r) => new TextRun({ text: r.text, italics: r.italic, bold: r.bold })),
            indent: indent ? { firstLine: 720 } : undefined,
          }),
    );
}

/**
 * Standard manuscript format Word file (Times New Roman 12, double spaced, each chapter on a new
 * page). Runs in the browser or on the server; returns a Blob.
 */
export async function buildDocx(
  book: { title: string; author: string; premise?: string; outline?: string },
  chapters: { title: string; content: string }[],
  withOutline: boolean,
): Promise<Blob> {
  const body: Paragraph[] = [new Paragraph({ text: book.title, heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER })];
  if (book.author) body.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `by ${book.author}`, italics: true })] }));
  if (withOutline) {
    if (book.premise) body.push(new Paragraph({ text: "Premise", heading: HeadingLevel.HEADING_2 }), ...paras(book.premise));
    if (book.outline) body.push(new Paragraph({ text: "Outline", heading: HeadingLevel.HEADING_2 }), ...paras(book.outline));
  }
  for (const c of chapters) {
    body.push(new Paragraph({ children: [new PageBreak()] }));
    body.push(new Paragraph({ text: c.title, heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { after: 400 } }));
    body.push(...paras(c.content, true));
  }
  const doc = new Document({
    creator: book.author || "MANTIS Studio",
    title: book.title,
    styles: { default: { document: { run: { font: "Times New Roman", size: 24 }, paragraph: { spacing: { line: 480 } } } } },
    sections: [{ children: body }],
  });
  return Packer.toBlob(doc);
}
