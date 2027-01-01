# @utils/cli

Console helpers for Paper command-line programs on Linux (glibc), Windows (UCRT) and macOS. Requires Paper v0.4.0 or later.

```sh
paperclip add @utils/cli
```

```typescript
import { confirm, die, prompt } from "@utils/cli";

function main(): void {
    const name = prompt("Name", "world", "Expected a name on stdin.");
    if (name.length > 40) die("Name must be at most 40 bytes.");
    if (confirm("Say hello?", true, "Expected a confirmation on stdin.")) {
        print("Hello, " + name);
    }
}
```

- `readLine()` returns an `InputLine` with `text` and `eof`. It removes the LF or CRLF terminator and preserves other whitespace. A final unterminated line is returned normally. The next call returns empty text with `eof: true`.
- `prompt(label, defaultValue, eofMessage)` prints a label, reads a line from stdin, and trims the response. A blank line returns the default. EOF after a partial line accepts that line. EOF before any input reports the supplied message and exits with status 1.
- `confirm(label, defaultYes, eofMessage)` accepts `y`, `yes`, `n` or `no` regardless of ASCII case. A blank line uses the default. Other answers prompt again.
- `die(message)` writes to stderr and exits with status 1.

These helpers were extracted from [Paperclip](https://github.com/Paperclip-lang/paperclip).

## Terminal output

```typescript
import { isStdoutTerminal, writeStdout } from "@utils/cli/terminal";

function main(): void {
    if (isStdoutTerminal()) {
        writeStdout("\rWorking…");
    }
}
```

- `isStdoutTerminal()` checks whether stdout is attached to a terminal.
- `isTTY(fd)` checks stdin (0), stdout (1) or stderr (2).
- `write(text)` writes and flushes stdout without adding a newline.
- `writeStdout(text)` writes and flushes text without adding a newline. It returns false on a write or flush error.
- `columnsFromEnvironment()` reads a positive width of up to four digits from `COLUMNS`. It returns zero if no valid width is set.

To try the current source, clone this repository into your project's `paper_modules/@utils/cli` directory.

Set `PAPER_CLI` to the Paper executable or the compiler's `bin/paper.mjs`, then run `node --test tests/*.test.mjs`.

## License

This package is licensed under the [Apache License 2.0](LICENSE).
