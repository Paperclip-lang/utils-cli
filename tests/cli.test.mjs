import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

const temp = mkdtempSync(join(tmpdir(), "utils-cli-"));
const executable = join(temp, process.platform === "win32" ? "cli.exe" : "cli");
const source = join(temp, "main.paper");

before(() => {
  assert.ok(process.env.PAPER_CLI, "Set PAPER_CLI to the Paper executable or bin/paper.mjs");
  const packageDir = join(temp, "paper_modules", "@utils", "cli");
  mkdirSync(join(packageDir, "src"), { recursive: true });
  copyFileSync(new URL("../paperclip.json", import.meta.url), join(packageDir, "paperclip.json"));
  copyFileSync(new URL("../src/cli.paper", import.meta.url), join(packageDir, "src", "cli.paper"));
  copyFileSync(new URL("../src/terminal.paper", import.meta.url), join(packageDir, "src", "terminal.paper"));
  writeFileSync(source, `
    import { confirm, prompt, readLine } from "@utils/cli";
    import { isStdoutTerminal, isTTY, write, columnsFromEnvironment } from "@utils/cli/terminal";
    import { process } from "std:process";

    function main(): void {
      if (process.argv[1] == "terminal") {
        print(isStdoutTerminal());
        print(isTTY(0));
        print(isTTY(1));
        print(isTTY(2));
        print(isTTY(-1));
        print(columnsFromEnvironment());
        const success = write("café\\r");
        if (!success) process.exit(2);
      } else if (process.argv[1] == "read") {
        for (let i: usize = 0; i < 4; i++) {
          const line = readLine();
          print(line.eof);
          print("[" + line.text + "]");
        }
      } else if (process.argv[1] == "prompt") {
        print(prompt("Name", "world", "Expected input."));
      } else {
        print(confirm("Continue?", process.argv[1] == "yes", "Expected a confirmation."));
      }
    }
  `);
  const compiler = process.env.PAPER_CLI;
  const args = ["build", source, "-o", executable];
  if (compiler.endsWith(".mjs")) {
    execFileSync(process.execPath, [compiler, ...args], { stdio: "inherit" });
  } else {
    execFileSync(compiler, args, { stdio: "inherit" });
  }
});

after(() => rmSync(temp, { recursive: true, force: true }));

function run(mode, input, env = process.env) {
  const result = spawnSync(executable, [mode], { input, encoding: "utf8", timeout: 5000, env });
  assert.ifError(result.error);
  return {
    status: result.status,
    stdout: result.stdout.replaceAll("\r\n", "\n"),
    stderr: result.stderr.replaceAll("\r\n", "\n"),
  };
}

test("readLine handles CRLF, a blank line, an unterminated UTF-8 line, and EOF", () => {
  assert.deepEqual(run("read", "  paper  \r\n\nñ"), {
    status: 0,
    stdout: "false\n[  paper  ]\nfalse\n[]\nfalse\n[ñ]\ntrue\n[]\n",
    stderr: "",
  });
});

test("prompt preserves the default and reports premature EOF", () => {
  assert.equal(run("prompt", "\n").stdout, "Name (world):\nworld\n");
  assert.deepEqual(run("prompt", ""), {
    status: 1,
    stdout: "Name (world):\n",
    stderr: "Expected input.\n",
  });
});

test("confirm retries invalid input and accepts mixed case and blank defaults", () => {
  assert.deepEqual(run("no", "invalid\n YeS "), {
    status: 0,
    stdout: "Continue? (yes/no) (no):\nPlease answer yes or no.\nContinue? (yes/no) (no):\ntrue\n",
    stderr: "",
  });
  assert.match(run("no", "  \n").stdout, /\nfalse\n$/);
  assert.match(run("yes", "\n").stdout, /\ntrue\n$/);
  assert.match(run("yes", "nO\n").stdout, /\nfalse\n$/);
  const eof = run("no", "invalid\n");
  assert.equal(eof.status, 1);
  assert.equal(eof.stderr, "Expected a confirmation.\n");
});

test("terminal helpers detect redirected stdout, preserve bytes and read COLUMNS", () => {
  for (const [columns, expected] of [["132", 132], ["1", 1], ["", 0], ["90x", 0], ["10000", 0]]) {
    assert.deepEqual(run("terminal", "", { ...process.env, COLUMNS: columns }), {
      status: 0,
      stdout: `false\nfalse\nfalse\nfalse\nfalse\n${expected}\ncafé\r`,
      stderr: "",
    });
  }
});
