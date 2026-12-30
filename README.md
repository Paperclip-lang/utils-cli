# @utils/cli

Console helpers for Paper command-line programs on Linux (glibc) and Windows (UCRT). Requires Paper v0.2.0.

```sh
paperclip add @utils/cli
```

```typescript
import { die, prompt } from "@utils/cli";

function main(): void {
    const name = prompt("Name", "world", "Expected a name on stdin.");
    if (name.length > 40) die("Name must be at most 40 bytes.");
    print("Hello, " + name);
}
```

- `prompt(label, defaultValue, eofMessage)` prints a label, reads a line from stdin, and trims the response. A blank line returns the default. EOF after a partial line accepts that line. EOF before any input reports the supplied message and exits with status 1.
- `die(message)` writes to stderr and exits with status 1.

These helpers were extracted from [Paperclip](https://github.com/Paperclip-lang/paperclip).
