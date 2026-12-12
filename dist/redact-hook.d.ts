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
/** The published hook's name: one dot-separated name, owned by the first provider. */
export declare const REDACT_TEXT_HOOK = "sigrun.redact-text";
/** Build the warden's `sigrun.redact-text` provider. */
export declare function createRedactTextHook(): PublishedHook;
