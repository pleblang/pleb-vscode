import * as vscode from "vscode";

export interface TestTarget {
  name: string;
  kind: "law" | "test";
  line: number;
}

const LAW_RE = /^law\s+([a-z_][a-zA-Z0-9_]*)\b/;
const TEST_RE = /^func\s+(test_[a-zA-Z0-9_]*)\s*\(/;

export function findTestTargets(source: string): TestTarget[] {
  const targets: TestTarget[] = [];
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lm = LAW_RE.exec(line);
    if (lm) {
      targets.push({ name: lm[1], kind: "law", line: i });
      continue;
    }
    const tm = TEST_RE.exec(line);
    if (tm) {
      targets.push({ name: tm[1], kind: "test", line: i });
    }
  }
  return targets;
}

export class PlebCodeLensProvider implements vscode.CodeLensProvider {
  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const targets = findTestTargets(document.getText());
    return targets.map((t) => {
      const range = new vscode.Range(t.line, 0, t.line, 0);
      const label = t.kind === "law" ? `▶ Run pleb test (law ${t.name})` : `▶ Run pleb test (${t.name})`;
      return new vscode.CodeLens(range, {
        title: label,
        command: "pleb.runTest",
        arguments: [document.uri.fsPath, t.name],
      });
    });
  }
}
