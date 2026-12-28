import { execFile } from "child_process";
import * as vscode from "vscode";
import { LanguageClient, LanguageClientOptions, ServerOptions } from "vscode-languageclient/node";
import { PlebCodeLensProvider } from "./codelens";
import { registerFallback, runPlebFmt } from "./fallback";

let client: LanguageClient | undefined;
let fallbackDisposables: vscode.Disposable[] = [];

function getPlebPath(): string {
  return vscode.workspace.getConfiguration("pleb").get<string>("path", "pleb");
}

function hasLspSupport(plebPath: string): Promise<boolean> {
  return new Promise((resolve) => {
    execFile(plebPath, ["--help"], { timeout: 10000 }, (_err, stdout) => {
      resolve(typeof stdout === "string" && stdout.includes("lsp"));
    });
  });
}

async function startClient(context: vscode.ExtensionContext): Promise<void> {
  const plebPath = getPlebPath();
  const enableLsp = vscode.workspace.getConfiguration("pleb").get<boolean>("enableLsp", true);
  if (enableLsp && (await hasLspSupport(plebPath))) {
    const serverOptions: ServerOptions = {
      command: plebPath,
      args: ["lsp"],
    };
    const clientOptions: LanguageClientOptions = {
      documentSelector: [{ scheme: "file", language: "pleb" }],
    };
    client = new LanguageClient("pleb-lsp", "Pleb Language Server", serverOptions, clientOptions);
    try {
      await client.start();
      return;
    } catch {
      client = undefined;
    }
  }
  fallbackDisposables = registerFallback(context, getPlebPath);
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  context.subscriptions.push(
    vscode.languages.registerCodeLensProvider({ language: "pleb" }, new PlebCodeLensProvider()),
    vscode.commands.registerCommand("pleb.runTest", async (filePath?: string, targetName?: string) => {
      const target = filePath || vscode.window.activeTextEditor?.document.uri.fsPath || ".";
      const label = targetName ? `test (${targetName})` : "test";
      const execution = new vscode.ProcessExecution(getPlebPath(), ["test", target]);
      const task = new vscode.Task(
        { type: "pleb" },
        vscode.TaskScope.Workspace,
        label,
        "pleb",
        execution,
      );
      task.presentationOptions = { reveal: vscode.TaskRevealKind.Always, focus: false, clear: true };
      await vscode.tasks.executeTask(task);
    }),
    vscode.commands.registerCommand("pleb.formatDocument", async () => {
      const doc = vscode.window.activeTextEditor?.document;
      if (!doc || doc.languageId !== "pleb") return;
      if (client) {
        await vscode.commands.executeCommand("editor.action.formatDocument");
      } else {
        await doc.save();
        await runPlebFmt(getPlebPath(), doc.uri.fsPath);
      }
    }),
    vscode.commands.registerCommand("pleb.restartServer", async () => {
      if (client) {
        await client.stop();
        client = undefined;
      }
      for (const d of fallbackDisposables) d.dispose();
      fallbackDisposables = [];
      await startClient(context);
    }),
  );
  await startClient(context);
}

export async function deactivate(): Promise<void> {
  if (client) {
    await client.stop();
    client = undefined;
  }
}
