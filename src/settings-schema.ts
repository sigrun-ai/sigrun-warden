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

import { arr, bool, lit, num, obj, opt, str, type Static, union } from "@earendil-works/pi-schema";

/**
 * Widen a TypeBox schema to the host's structural JSON-Schema contract
 * (`SettingsJsonSchema = Readonly<Record<string, unknown>>`): TypeBox's
 * TObject carries no string index signature, but every schema it builds
 * IS a plain JSON object. The `Static` type stays on the original.
 */
function asJsonSchema<T>(schema: T): SettingsJsonSchema {
	return schema as SettingsJsonSchema;
}

/** The host's structural JSON-Schema contract (nameable in an emitted .d.ts). */
export type SettingsJsonSchema = Readonly<Record<string, unknown>>;

/** What a rule's pattern is matched against (`classify.ts`'s rule targets). */
const RULE_MATCH_SCHEMA = union(
	[lit("command"), lit("path"), lit("tool")],
	{
		title: "Match",
		description:
			"What the pattern is matched against: the raw command string, any string argument, or the tool name.",
		"x-sigrun-apply": "live",
	},
);

/** `deny` blocks the call, `hold` makes it destructive, `warn` only logs it. */
const RULE_LEVEL_SCHEMA = union(
	[lit("warn"), lit("hold"), lit("deny")],
	{
		title: "Level",
		description: "`deny` blocks the call, `hold` makes it destructive, `warn` only logs.",
		"x-sigrun-apply": "live",
	},
);

/**
 * One rule of the rule list. The old parser dropped an entry whose `match`,
 * `pattern` or `level` was missing or outside the listed values; the
 * checked read drops the same entries.
 */
const RULE_SCHEMA = obj(
	{
		match: RULE_MATCH_SCHEMA,
		pattern: str({
			title: "Pattern",
			description: "Anchored `*`-only glob; `?` and `**` are literal.",
			"x-sigrun-apply": "live",
		}),
		level: RULE_LEVEL_SCHEMA,
	},
	{
		title: "Rule",
		description: "One rule over a command, a path, or a tool name.",
		"x-sigrun-summary": ["match", "pattern", "level"],
	},
);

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

export const CLEARANCE_SCHEMA = obj(
	{
		job: str({
			title: "Job",
			description: "The job's id (`ext:<extension>:<job>`) or a fire's id.",
			"x-sigrun-job": true,
			"x-sigrun-apply": "live",
		}),
		tools: arr(
			str({
				title: "Tool",
				description: "A tool name, e.g. `acme-media/torrents_remove`.",
				"x-sigrun-tool": true,
			}),
			{
				title: "Tools",
				description: "The tools this job may run autonomously.",
				"x-sigrun-apply": "live",
			},
		),
	},
	{
		title: "Clearance",
		description: "A job's autonomous tool list.",
		"x-sigrun-key": "job",
		"x-sigrun-summary": ["job", "tools"],
	},
);

export type Clearance = Static<typeof CLEARANCE_SCHEMA>;

/** A user's personal clearances (My Settings → Warden). */
const wardenUserSource = obj({
		clearances: arr(CLEARANCE_SCHEMA, {
			title: "Clearances",
			description:
				"Your jobs allowed to run the listed tools autonomously, each only after its card check passes.",
			default: [],
			"x-sigrun-apply": "live",
		}),
	}, { open: true });

export type WardenUserSettings = Static<typeof wardenUserSource>;

/** A threshold: a judgment score in 0..1, both ends inclusive (the old parser's bound). */
function threshold(title: string, description: string, defaultValue: number) {
	return num({
		title,
		description,
		minimum: 0,
		maximum: 1,
		default: defaultValue,
		"x-sigrun-apply": "live",
	});
}

/**
 * A retention window in days. The old parser took any finite value >= 0;
 * `restart` because the hold log prunes once per process.
 */
function retention(title: string, description: string, defaultValue: number) {
	return num({
		title,
		description,
		minimum: 0,
		default: defaultValue,
		"x-sigrun-apply": "restart",
	});
}

/** The deleted parser's defaults, key for key — the schema's own `default`s. */
const DEFAULTS = {
	judge: { enabled: true },
	thresholds: { clearAsk: 0.7, card: 0.7, irreversible: 0.9 },
	steerBudget: 3,
	retentionDays: { calls: 90, holds: 365 },
} as const;

const wardenSettingsSource = obj({
		judge: obj(
			{
				enabled: bool({
					title: "Enabled",
					description:
						"False: no judge calls at all. Every unjudged call then holds on the person (live) or blocks + escalates (a job).",
					default: DEFAULTS.judge.enabled,
					"x-sigrun-apply": "live",
				}),
			},
			{
				title: "Judge",
				description: "The decision model's clear-ask judgment.",
				default: { ...DEFAULTS.judge },
				"x-sigrun-apply": "live",
			},
		),
		decisionModel: opt(
			str({
				title: "Decision model",
				description: "The `provider/model` the judge calls. Absent: the core decisions model.",
				minLength: 1,
				"x-sigrun-apply": "live",
				"x-sigrun-model": "decision",
			}),
		),
		thresholds: obj(
			{
				clearAsk: threshold(
					"Clear ask",
					"At or above this score a clearly-named live call runs without asking the person.",
					DEFAULTS.thresholds.clearAsk,
				),
				card: threshold(
					"Card",
					"At or above this score a cleared job call meets its card check; below it the call blocks + escalates.",
					DEFAULTS.thresholds.card,
				),
				irreversible: threshold(
					"Irreversible",
					"At or above this score an unclassified shell command or unannotated MCP tool counts as destructive.",
					DEFAULTS.thresholds.irreversible,
				),
			},
			{
				title: "Thresholds",
				description: "The judge's score thresholds, each in 0..1.",
				default: { ...DEFAULTS.thresholds },
				"x-sigrun-apply": "live",
			},
		),
		clearances: arr(CLEARANCE_SCHEMA, {
			title: "Clearances",
			description:
				"Jobs allowed to run the listed tools autonomously, each only after its per-target card check passes.",
			default: [],
			"x-sigrun-apply": "live",
		}),
		rules: arr(RULE_SCHEMA, {
			title: "Rules",
			description: "Rules over commands, paths and tool names; `deny` blocks, `warn` logs.",
			default: [],
			"x-sigrun-apply": "live",
		}),
		cardModel: opt(
			str({
				title: "Skill card model",
				description:
					"The `provider/model` that condenses a job's skill into a skill card — when each destructive tool may run, what evidence it needs, when to escalate. Cleared job calls are checked against these cards. Absent: core's utility role.",
				minLength: 1,
				"x-sigrun-apply": "live",
				"x-sigrun-model": "chat",
			}),
		),
		steerBudget: num({
			title: "Steer budget",
			description:
				"Steers per run before the warden asks the person itself instead of steering the model again.",
			minimum: 0,
			default: DEFAULTS.steerBudget,
			"x-sigrun-apply": "live",
		}),
		retentionDays: obj(
			{
				calls: retention(
					"Calls",
					"Days of call records the hold log keeps.",
					DEFAULTS.retentionDays.calls,
				),
				holds: retention(
					"Holds",
					"Days of hold records the hold log keeps.",
					DEFAULTS.retentionDays.holds,
				),
			},
			{
				title: "Retention days",
				description:
					"How long the hold log keeps each record class. Pruning runs once per process, so a new window takes effect at the next boot.",
				default: { ...DEFAULTS.retentionDays },
				"x-sigrun-apply": "restart",
			},
		),
	}, { open: true });

export type WardenSettings = Static<typeof wardenSettingsSource>;

/**
 * A fresh copy of the declared defaults (`DEFAULTS`, the schema's own
 * `default`s). Internal call sites and test fixtures overlay it; every call
 * returns new blocks, so no two callers share one object.
 */
export function defaultSettings(): WardenSettings {
	return {
		judge: { ...DEFAULTS.judge },
		thresholds: { ...DEFAULTS.thresholds },
		clearances: [],
		rules: [],
		steerBudget: DEFAULTS.steerBudget,
		retentionDays: { ...DEFAULTS.retentionDays },
	};
}

/**
 * The exported schemas.
 *
 * The annotation is for DECLARATION EMIT: pi-schema brands a schema with a
 * private `STATIC` symbol that `tsc --declaration` cannot name on an exported
 * const (TS4023). The settings TYPES above derive from the unannotated
 * bindings, so `Static<>` still describes the settings object exactly.
 */
export const WARDEN_USER_SCHEMA: Readonly<Record<string, unknown>> = wardenUserSource;
export const WARDEN_SETTINGS_SCHEMA: Readonly<Record<string, unknown>> = wardenSettingsSource;
