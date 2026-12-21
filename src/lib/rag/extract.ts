import JSZip from "jszip";
import { extractText } from "unpdf";

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export async function extractPdfText(buffer: Buffer): Promise<string> {
  const result = await extractText(new Uint8Array(buffer), {
    mergePages: true,
  });
  return normalizeExtractedText(result.text ?? "");
}

function extractXmlTextRuns(xml: string): string {
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<a:p\b[^>]*>[\s\S]*?<\/a:p>/g);

  if (!pMatches) {
    const tMatches = xml.match(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g) ?? [];
    return tMatches
      .map((m) => decodeXmlEntities(m.replace(/<[^>]+>/g, "")))
      .join(" ")
      .trim();
  }

  for (const p of pMatches) {
    const tMatches = p.match(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g) ?? [];
    const line = tMatches
      .map((m) => decodeXmlEntities(m.replace(/<[^>]+>/g, "")))
      .join("")
      .trim();
    if (line) {
      paragraphs.push(line);
    }
  }

  return paragraphs.join("\n");
}

function parseSlideIndex(path: string): number {
  const match = path.match(/(\d+)\.xml$/);
  return match ? Number(match[1]) : 0;
}

export async function extractPptxText(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => parseSlideIndex(a) - parseSlideIndex(b));

  const sections: string[] = [];
  for (const slidePath of slidePaths) {
    const slideNum = parseSlideIndex(slidePath);
    const slideXml = await zip.file(slidePath)?.async("string");
    if (!slideXml) continue;

    const slideText = extractXmlTextRuns(slideXml);
    const notesPath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
    const notesXml = await zip.file(notesPath)?.async("string");
    const notesText = notesXml ? extractXmlTextRuns(notesXml) : "";

    const parts: string[] = [];
    if (slideText) parts.push(slideText);
    if (notesText) parts.push(`Speaker notes: ${notesText}`);

    if (parts.length > 0) {
      sections.push(`Slide ${slideNum}:\n${parts.join("\n")}`);
    }
  }

  return normalizeExtractedText(sections.join("\n\n"));
}

export function normalizeExtractedText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function chunkText(
  text: string,
  options: { maxChars?: number; overlap?: number } = {}
): string[] {
  const maxChars = options.maxChars ?? 900;
  const overlap = options.overlap ?? 140;
  const cleaned = normalizeExtractedText(text);
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const chunks: string[] = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + maxChars, cleaned.length);

    if (end < cleaned.length) {
      const windowSlice = cleaned.slice(start, end);
      const breakCandidates = [
        windowSlice.lastIndexOf("\n\n"),
        windowSlice.lastIndexOf("\n"),
        windowSlice.lastIndexOf(". "),
        windowSlice.lastIndexOf(" "),
      ];
      const bestBreak = breakCandidates.find((idx) => idx > maxChars * 0.45);
      if (bestBreak !== undefined && bestBreak > 0) {
        end = start + bestBreak + 1;
      }
    }

    const slice = cleaned.slice(start, end).trim();
    if (slice) {
      chunks.push(slice);
    }

    if (end >= cleaned.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}

