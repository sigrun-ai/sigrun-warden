/**
 * The warden's declared settings (settings rework, Task 4): the whole
 * operator surface as one JSON Schema, declared through
 * `host.settings.declare`. Core generates the settings page's form from it,
 * applies the defaults and repairs a malformed stored value back to its
 * default — the per-key fall-back the deleted `parseSettings` parser had,
 * now with a load-time warning and an admin notice instead of a silent
 * `console.warn`.
 *
 * Nobody reads settings during the factory: this extension's declared name
 * (`sigrun.warden`) resolves to the slug `sigrun-warden` while its package
 * is `@sigrun/warden` (the loader's provisional slug `warden`), so a
 * factory-time read would resolve the file the settings page never writes —
 * core's slug-mismatch gate names that bug. Every read is per tool call, so
 * each property is `live` — except `retentionDays`: the hold log prunes once
 * per process (`startPruneOnce`), so a new window lands at the next boot.
 * Each job clearance read also checks the job owner's separate per-user list.
 */
import { type Static } from "@earendil-works/pi-schema";
/** The host's structural JSON-Schema contract (nameable in an emitted .d.ts). */
export type SettingsJsonSchema = Readonly<Record<string, unknown>>;
/**
 * One clearance: a job that may run the listed tools autonomously, each
 * call only after its per-target card check passes. The old parser dropped
 * an entry without a string `job` and a list of strings `tools`.
 */
/**
 * The `x-sigrun-*` keywords are sigrun's own settings contract: the settings
 * form reads them, and pi-schema's `Annotations` type names none of them.
 * Merging them into that interface widens what every builder accepts, so the
 * schema below reads exactly as its JSON does — no cast, and `Static<...>`
 * keeps describing the settings object.
 */
declare module "@earendil-works/pi-schema" {
    interface Annotations<T = unknown> {
        "x-sigrun-apply"?: "live" | "restart";
        "x-sigrun-summary"?: readonly string[];
        "x-sigrun-key"?: string;
        "x-sigrun-env"?: string;
        "x-sigrun-overridable"?: boolean;
        "x-sigrun-model"?: string;
        "x-sigrun-inherit"?: boolean;
        "x-sigrun-job"?: boolean;
        "x-sigrun-tool"?: boolean;
    }
}
export declare const CLEARANCE_SCHEMA: import("@earendil-works/pi-schema").Schema<{
    job: string;
    tools: string[];
}>;
export type Clearance = Static<typeof CLEARANCE_SCHEMA>;
/** A user's personal clearances (My Settings → Warden). */
declare const wardenUserSource: import("@earendil-works/pi-schema").Schema<{
    clearances: {
        job: string;
        tools: string[];
    }[];
}>;
export type WardenUserSettings = Static<typeof wardenUserSource>;
declare const wardenSettingsSource: import("@earendil-works/pi-schema").Schema<{
    judge: {
        enabled: boolean;
    };
    decisionModel?: string | undefined;
    thresholds: {
        clearAsk: number;
        card: number;
        irreversible: number;
    };
    clearances: {
        job: string;
        tools: string[];
    }[];
    rules: {
        match: "command" | "path" | "tool";
        pattern: string;
        level: "deny" | "hold" | "warn";
    }[];
    cardModel?: string | undefined;
    steerBudget: number;
    retentionDays: {
        calls: number;
        holds: number;
    };
}>;
export type WardenSettings = Static<typeof wardenSettingsSource>;
/**
 * A fresh copy of the declared defaults (`DEFAULTS`, the schema's own
 * `default`s). Internal call sites and test fixtures overlay it; every call
 * returns new blocks, so no two callers share one object.
 */
export declare function defaultSettings(): WardenSettings;
/**
 * The exported schemas.
 *
 * The annotation is for DECLARATION EMIT: pi-schema brands a schema with a
 * private `STATIC` symbol that `tsc --declaration` cannot name on an exported
 * const (TS4023). The settings TYPES above derive from the unannotated
 * bindings, so `Static<>` still describes the settings object exactly.
 */
export declare const WARDEN_USER_SCHEMA: Readonly<Record<string, unknown>>;
export declare const WARDEN_SETTINGS_SCHEMA: Readonly<Record<string, unknown>>;
export {};
