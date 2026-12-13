import { redact } from "pi-warden";
import { Type } from "typebox";
/** The published hook's name: one dot-separated name, owned by the first provider. */
export const REDACT_TEXT_HOOK = "sigrun.redact-text";
/** The hook's input: the text to mask plus the tool it came from. */
const INPUT = Type.Object({ text: Type.String(), tool: Type.String() });
/** The hook's output: the masked text. */
const OUTPUT = Type.Object({ text: Type.String() });
/** Build the warden's `sigrun.redact-text` provider. */
export function createRedactTextHook() {
    return {
        name: REDACT_TEXT_HOOK,
        description: "Mask secrets in a tool result's text before it is written to a file (sigrun's tool-output spill).",
        input: INPUT,
        output: OUTPUT,
        async run(payload) {
            const { text } = payload;
            return { text: redact(text) };
        },
    };
}
