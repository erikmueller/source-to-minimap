import { type BundledLanguage, type BundledTheme, getSingletonHighlighter } from "shiki";
import * as fs from "node:fs/promises";
import * as path from "node:path";

export interface Args {
  theme?: BundledTheme;
  outFile?: string;
  lang?: BundledLanguage;
  scale?: number;
  ratio?: number;
}

interface Rect {
  offsetX: number;
  offsetY: number;
  size: number;
  color: string;
}

export const transform = async (sourceFile: string, args: Args) => {
  const theme = args.theme || "dark-plus";
  const lang = args.lang ?? (path.extname(sourceFile).slice(1) as BundledLanguage);

  const highlighter = await getSingletonHighlighter({
    themes: [theme],
    langs: [lang],
  }).catch(() => {
    throw new Error(
      `Couldn't determine language for ${sourceFile}. Please specify it with the --lang flag.`,
    );
  });

  const code = await fs.readFile(sourceFile, "utf-8");

  const { tokens, bg } = highlighter.codeToTokens(code, { theme, lang });

  const FACTOR = args.scale ?? 1;
  const RATIO = args.ratio ?? 16 / 10;

  const lineHeight = 10 * FACTOR;
  const rect = ({ offsetX, offsetY, size, color }: Rect) =>
    `<rect x="${offsetX}" y="${offsetY}" width="${size}" height="${lineHeight}" fill="${color}" />`;

  const lineSpacing = 1.5 * lineHeight;
  const maxLineWidth = tokens.reduce(
    (acc, line) =>
      Math.max(
        acc,
        line.reduce((lineAcc, { content }) => lineAcc + content.length, 0),
      ),
    0,
  );

  const height = Math.round(tokens.length * lineSpacing);
  const width = Math.round(height / RATIO);
  const blockSize = width / maxLineWidth;

  const output = tokens
    .map(
      (line, lineIndex) =>
        line.reduce(
          (acc, token) => {
            for (const part of token.content.split(" ")) {
              if (part === "") {
                acc.blocks.push(
                  rect({
                    size: blockSize,
                    color: "transparent",
                    offsetX: acc.offset,
                    offsetY: lineIndex * lineSpacing,
                  }),
                );

                acc.offset += blockSize;
              } else {
                acc.blocks.push(
                  rect({
                    size: part.length * blockSize,
                    color: token.color ?? "#FFFFFF",
                    offsetX: acc.offset,
                    offsetY: lineIndex * lineSpacing,
                  }),
                );

                acc.offset += part.length * blockSize;
              }
            }

            return acc;
          },
          { blocks: [] as string[], offset: 0 },
        ).blocks,
    )
    .join("\n");

  const paddingX = 2 * width * 0.1;
  const paddingY = 2 * height * 0.1;
  const outFile = args.outFile || "output.svg";

  await fs.writeFile(
    outFile,
    `<svg xmlns="http://www.w3.org/2000/svg" bgColor="#FFF" viewBox="${-paddingX / 2} ${-paddingY / 2} ${width + paddingX} ${height + paddingY}">
    <rect x="${-paddingX / 2}" y="${-paddingY / 2}" width="${width + paddingX}" height="${height + paddingY}" fill="${bg}"  />
    ${output}
  </svg>`,
  );

  return `Minimap (${width}x${height}) saved to ${outFile}.`;
};
