import { describe, expect, test } from "bun:test";
import { spawn, execFileSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const ROOT = path.resolve(import.meta.dir, "../..");
const PLEB_BIN = process.env.PLEB_BIN || path.join(os.homedir(), ".local", "bin", "pleb");

describe("pleb-vscode static assets", () => {
  test("TextMate grammar is valid JSON with source.pleb scope", () => {
    const raw = fs.readFileSync(path.join(ROOT, "syntaxes", "pleb.tmLanguage.json"), "utf8");
    const tm = JSON.parse(raw);
    expect(tm.scopeName).toBe("source.pleb");
    expect(tm.repository.comments).toBeDefined();
    expect(tm.repository.keywords).toBeDefined();
    expect(tm.repository.strings).toBeDefined();
  });

  test("language-configuration.json uses # line comment", () => {
    const raw = fs.readFileSync(path.join(ROOT, "language-configuration.json"), "utf8");
    const cfg = JSON.parse(raw);
    expect(cfg.comments.lineComment).toBe("#");
  });

  test("package.json declares pleb language, grammar, and commands", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    expect(pkg.contributes.languages[0].id).toBe("pleb");
    expect(pkg.contributes.grammars[0].scopeName).toBe("source.pleb");
    const cmds = pkg.contributes.commands.map((c: { command: string }) => c.command);
    expect(cmds).toContain("pleb.runTest");
    expect(cmds).toContain("pleb.formatDocument");
    expect(cmds).toContain("pleb.restartServer");
  });
});

describe("CodeLens target detection", () => {
  test("finds law and func test_* declarations", () => {
    const src = [
      "func helper(x: int) int { return x }",
      "law helper_id(x: int) {",
      "    helper(x) == x",
      "}",
      "func test_helper() err {",
      "    return noerr",
      "}",
    ].join("\n");
    const lawRe = /^law\s+([a-z_][a-zA-Z0-9_]*)\b/;
    const testRe = /^func\s+(test_[a-zA-Z0-9_]*)\s*\(/;
    const found: Array<{ name: string; kind: string; line: number }> = [];
    src.split("\n").forEach((line, i) => {
      const lm = lawRe.exec(line);
      if (lm) found.push({ name: lm[1], kind: "law", line: i });
      const tm = testRe.exec(line);
      if (tm) found.push({ name: tm[1], kind: "test", line: i });
    });
    expect(found).toEqual([
      { name: "helper_id", kind: "law", line: 1 },
      { name: "test_helper", kind: "test", line: 4 },
    ]);
  });
});

describe("pleb lsp integration (when compiler supports lsp)", () => {
  test("initialize / shutdown handshake against real pleb binary", async () => {
    if (!fs.existsSync(PLEB_BIN)) return;
    const help = execFileSync(PLEB_BIN, ["--help"], { encoding: "utf8" });
    if (!help.includes("lsp")) return;

    const proc = spawn(PLEB_BIN, ["lsp"]);
    const send = (obj: unknown) => {
      const body = Buffer.from(JSON.stringify(obj), "utf8");
      proc.stdin.write(`Content-Length: ${body.length}\r\n\r\n`);
      proc.stdin.write(body);
    };
    const readMsg = () =>
      new Promise<Record<string, unknown>>((resolve, reject) => {
        let buf = Buffer.alloc(0);
        const onData = (chunk: Buffer) => {
          buf = Buffer.concat([buf, chunk]);
          const sep = buf.indexOf("\r\n\r\n");
          if (sep >= 0) {
            const hdr = buf.subarray(0, sep).toString("ascii");
            const m = /content-length:\s*(\d+)/i.exec(hdr);
            if (!m) return;
            const len = parseInt(m[1], 10);
            if (buf.length >= sep + 4 + len) {
              proc.stdout.off("data", onData);
              resolve(JSON.parse(buf.subarray(sep + 4, sep + 4 + len).toString("utf8")));
            }
          }
        };
        proc.stdout.on("data", onData);
        proc.on("error", reject);
      });

    send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { processId: null, rootUri: null, capabilities: {} } });
    const init = (await readMsg()) as { result: { capabilities: { hoverProvider: boolean } } };
    expect(init.result.capabilities.hoverProvider).toBe(true);
    send({ jsonrpc: "2.0", method: "initialized", params: {} });
    send({ jsonrpc: "2.0", id: 2, method: "shutdown" });
    const shut = (await readMsg()) as { result: null };
    expect(shut.result).toBeNull();
    send({ jsonrpc: "2.0", method: "exit" });
    const code = await new Promise<number | null>((resolve) => proc.on("close", resolve));
    expect(code).toBe(0);
  });
});
