import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

/** Load the TypeScript catalogue/collections modules without a bundler. */
export async function loadSourceData(root) {
  const load = async (relativePath) => {
    const file = path.join(root, relativePath);
    const source = fs.readFileSync(file, "utf8");
    const output = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText;
    const encoded = Buffer.from(output, "utf8").toString("base64");
    return import(`data:text/javascript;base64,${encoded}`);
  };

  const catalogueModule = await load("src/data/catalogue.ts");
  const collectionsModule = await load("src/data/collections.ts");
  return {
    catalogue: catalogueModule.catalogue,
    researchPapers: catalogueModule.researchPapers ?? [],
    collections: collectionsModule.collections ?? [],
  };
}
