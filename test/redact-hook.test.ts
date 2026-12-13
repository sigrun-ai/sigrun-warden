/**
 * Task 10: the warden publishes `sigrun.redact-text`, the redaction seam
 * core's tool-output spill asks before it writes an over-cap result to a
 * file.
 */
import { expect, test } from "vitest";

import { createRedactTextHook, REDACT_TEXT_HOOK } from "../src/redact-hook.js";

test("the hook is named sigrun.redact-text and returns the text with secrets masked", async () => {
	// The literal is what the seam is: core's registry looks the hook up by name,
	// so a rename of the constant must fail here, not silently yield `absent`.
	expect(REDACT_TEXT_HOOK).toBe("sigrun.redact-text");
	const hook = createRedactTextHook();
	expect(hook.name).toBe(REDACT_TEXT_HOOK);
	const secret = "sk-" + "A".repeat(32);
	const out = (await hook.run({ text: `token=${secret}`, tool: "acme/list" }, {} as never)) as {
		text: string;
	};
	expect(out.text).not.toContain(secret);
	expect(out.text).toContain("token=");
});

test("text with nothing to mask comes back unchanged", async () => {
	const out = (await createRedactTextHook().run({ text: "plain", tool: "t" }, {} as never)) as {
		text: string;
	};
	expect(out.text).toBe("plain");
});
