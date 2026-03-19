#!/usr/bin/env node

import meow from "meow";
import { transform, type Args } from "./transform.ts";

const cli = meow(
  `
  Usage
    $ src2map <file> [options]

  Options
    --theme, -t  Vscode theme to use (default: "dark-plus")
    --lang, -l   Language to use for syntax highlighting (default: inferred from file extension)
    --outFile, -o  Output file (default: "output.svg")
    --scale, -s  Scale factor for the output image (default: 1)
    --ratio, -r  Aspect ratio for the output image (default: 16/10)

  Examples
    $ ./src2map src/index.ts --theme dracula --lang typescript
`,
  {
    importMeta: import.meta,
    flags: {
      outFile: {
        type: "string",
        shortFlag: "o",
        default: "output.svg",
      },
      theme: {
        type: "string",
        shortFlag: "t",
        default: "dark-plus",
      },
      lang: {
        type: "string",
        shortFlag: "l",
      },
      scale: {
        type: "number",
        shortFlag: "s",
        default: 1,
      },
      ratio: {
        type: "number",
        shortFlag: "r",
        default: 16 / 10,
      },
    },
  },
);

(async () => {
  const { flags, input } = cli;

  if (input.length === 0) {
    return cli.showHelp();
  }

  try {
    const result = await transform(input[0], flags as Args);

    process.stdout.write(`\n${result}`);
  } catch (error) {
    process.stderr.write(`\n\x1b[31m${error}\x1b[0m`);
    process.exit(1);
  }
})();
