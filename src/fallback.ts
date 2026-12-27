import { execFile } from "child_process";
import * as vscode from "vscode";

export interface PlebJsonDiagnostic {
  code: string;
  severity: "error" | "warning";
  file: string;
  line: number;
  col: number;
  end_line: number;
  end_col: number;
  message: string;
  hint: string;
}

export interface PlebCheckJson {
  ok: boolean;
  diagnostics: PlebJsonDiagnostic[];
}

export function runPlebCheckJson(plebPath: string, filePath: string): Promise<PlebCheckJson> {
  return new Promise((resolve) => {
    execFile(plebPath, ["check", "--format", "json", filePath], { timeout: 30000 }, (_err, stdout) => {
      try {
        resolve(JSON.parse(stdout) as PlebCheckJson);
      } catch {
        resolve({ ok: true, diagnostics: [] });
      }
    });
  });
}

export function runPlebFmt(plebPath: string, filePath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(plebPath, ["fmt", filePath], { timeout: 30000 }, (err, _stdout, stderr) => {
      if (err) {
        reject(new Error(stderr || err.message));
      } else {
        resolve();
      }
    });
  });
}

export function registerFallback(
  context: vscode.ExtensionContext,
  getPlebPath: () => string,
): vscode.Disposable[] {
  const collection = vscode.languages.createDiagnosticCollection("pleb");
  const update = async (doc: vscode.TextDocument) => {
    if (doc.languageId !== "pleb" || doc.uri.scheme !== "file") return;
    const res = await runPlebCheckJson(getPlebPath(), doc.uri.fsPath);
    const diags = res.diagnostics.map((d) => {
      const range = new vscode.Range(
        Math.max(0, d.line - 1),
        Math.max(0, d.col - 1),
        Math.max(0, d.end_line - 1),
        Math.max(0, d.end_col - 1),
      );
      const sev = d.severity === "warning" ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error;
      const msg = d.hint ? `${d.message} (hint: ${d.hint})` : d.message;
      const diag = new vscode.Diagnostic(range, msg, sev);
      diag.code = d.code;
      diag.source = "pleb";
      return diag;
    });
    collection.set(doc.uri, diags);
  };

  const formatter = vscode.languages.registerDocumentFormattingEditProvider("pleb", {
    async provideDocumentFormattingEdits(doc: vscode.TextDocument) {
      if (doc.uri.scheme !== "file") return [];
      await doc.save();
      await runPlebFmt(getPlebPath(), doc.uri.fsPath);
      return [];
    },
  });

  const subs = [
    collection,
    formatter,
    vscode.workspace.onDidOpenTextDocument(update),
    vscode.workspace.onDidSaveTextDocument(update),
  ];
  context.subscriptions.push(...subs);
  return subs;
}
