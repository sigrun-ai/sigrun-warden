import { redact } from "pi-warden";
import { obj, str } from "@earendil-works/pi-schema";
/** The published hook's name: one dot-separated name, owned by the first provider. */
export const REDACT_TEXT_HOOK = "sigrun.redact-text";
/** The hook's input: the text to mask plus the tool it came from. */
const INPUT = obj({ text: str(), tool: str() }, { open: true });
/** The hook's output: the masked text. */
const OUTPUT = obj({ text: str() }, { open: true });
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
