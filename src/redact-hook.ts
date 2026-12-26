/**
 * The redaction seam (tool-output-spill plan, Task 10): the warden
 * publishes `sigrun.redact-text`, the published hook core's tool-output
 * spill asks before it writes an over-cap tool result to a file. The
 * function is the one `after.ts` already masks every result with, so a
 * spilled file carries exactly the masking an in-transcript result would.
 *
 * The hook is stateless and touches nothing in the host: it takes the
 * text, returns it masked. The `tool` field is part of the seam's fixed
 * shape (the caller names the tool the text came from); pi-warden's
 * patterns are content-based, so it does not steer the masking. The
 * registry validates the payload against `input` before `run` sees it.
 */
import type { PublishedHook } from "@sigrun/sigrun/extension";
import { redact } from "pi-warden";
import { obj, str } from "@earendil-works/pi-schema";

/** The published hook's name: one dot-separated name, owned by the first provider. */
export const REDACT_TEXT_HOOK = "sigrun.redact-text";

/** The hook's input: the text to mask plus the tool it came from. */
const INPUT = obj({ text: str(), tool: str() }, { open: true });

/** The hook's output: the masked text. */
const OUTPUT = obj({ text: str() }, { open: true });

/** What `run` receives: the registry validated the payload against {@link INPUT}. */
interface RedactTextPayload {
	readonly text: string;
	/** Carried because core fixes the seam's payload shape; it does not steer masking. */
	readonly tool: string;
}

/** Build the warden's `sigrun.redact-text` provider. */
export function createRedactTextHook(): PublishedHook {
	return {
		name: REDACT_TEXT_HOOK,
		description:
			"Mask secrets in a tool result's text before it is written to a file (sigrun's tool-output spill).",
		input: INPUT,
		output: OUTPUT,
		async run(payload) {
			const { text } = payload as RedactTextPayload;
			return { text: redact(text) };
		},
	};
}
