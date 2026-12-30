import { expect, test } from "bun:test";
import { hits, isSlop, proseLines, readable } from "./check.ts";
import { addedLines, comment, decide, key, newHits, readState } from "./gate.ts";

const ids = (text: string, file = "a.md") => hits(proseLines(file, text)).map((h) => h.rule.id);

// Sentences that were public, and what replaced them.
const REWRITTEN: [string, string, string][] = [
	["**確かめ方:** 3 つの値が表示されます。", "ja-coined", "**確認方法:** 3 つの値が表示されます。"],
	["バケットに確かめの object を書き、取得し、一覧を取得します。", "ja-coined", "バケットに確認用のオブジェクトを書き込み、取得と一覧の取得を試します。"],
	["指摘の当たり方を確かめてから変えます。", "ja-coined", "どのような指摘が出るかを確認してから変えます。"],
	["書く直しを名前で選ぶ引数", "ja-coined", "適用する修正を名前で選ぶ引数"],
	["Cache keys determine not just reuse, but how old files are carried forward.", "en-contrast", "Cache keys determine reuse and how old files are carried forward."],
	["Runs sisakulint — a fast linter — and uploads the results.", "en-dash", "Runs sisakulint, a static linter, and uploads the results."],
];
for (const [before, id, after] of REWRITTEN) {
	test(`flags: ${before}`, () => {
		expect(ids(before)).toContain(id);
		expect(ids(after)).toEqual([]);
	});
}

test.each([
	"結論から言うと、速くなります。", "ぜひお試しください。", "単なる検査ツールではなく、基盤です。",
	"シームレスに連携します。", "この設定は静かに壊れます。", "設定は一つ——それだけです。",
	"It seamlessly leverages your workflow.", "It's worth noting that the token expires.",
])("flags: %s", (s) => expect(isSlop(hits(proseLines("a.md", s)))).toBe(true));

test.each([
	"設定を確かめます。", "設定を確かめてから進みます。", "見直しの手順です。", "やり直しは不要です。", "書き直しが必要です。", "手直しの時間です。",
	"トークンは保存しません。", "| なし | — |", "| — | — |", "本番ではなく検証環境で実行します。",
	"Run it with `--fix — all`.", "Pin the action to a commit SHA.", "This is a robust, widely used format.",
	"One dash — alone is not enough.",
])("passes: %s", (s) => expect(isSlop(hits(proseLines("a.md", s)))).toBe(false));

test("reads prose only: no fenced code, comments or link targets; strings of a source file", () => {
	expect(ids("```\n確かめ方: x\n```\n本文です。")).toEqual([]);
	expect(readable("a.ts", "// 確かめ方の一覧")).toBe("");
	expect(ids('const a = "確かめ方を見る";', "a.ts")).toEqual(["ja-coined"]);
	expect(ids("[設定](#確かめ方)")).toEqual([]);
});

test("reads the added lines of a patch", () => {
	expect([...addedLines("@@ -1,2 +1,3 @@\n a\n-b\n+c\n+d\n@@ -9 +10,2 @@\n x\n+y")]).toEqual([2, 3, 11]);
	const base = "確かめ方: a\n本文\n";
	expect(newHits("a.md", `本文\n${base}`, base, "@@ -1,2 +1,3 @@\n+本文\n 確かめ方: a\n 本文")).toEqual([]);
	expect(newHits("a.md", "本文\n確かめ方: a\n", base, "@@ -1,2 +1,2 @@\n-確かめ方: a\n 本文\n+確かめ方: a")).toEqual([]);
	expect(newHits("a.md", `${base}確かめ方: b`, base, "@@ -2 +2,2 @@\n 本文\n+確かめ方: b")).toHaveLength(1);
});

test("holds until a person releases the listed sentences, and holds a new one again", () => {
	const first = hits(proseLines("a.md", "ぜひお試しください。"));
	const second = hits(proseLines("a.md", "シームレスに連携します。"));
	const none = { held: [], released: [] };
	const opened = decide(first, none, { action: "opened", sender: "User" });
	expect(opened.hold).toBe(true);
	expect(opened.state.held).toEqual(first.map(key));
	// Marking a draft ready before the sentences were listed releases nothing.
	expect(decide(first, none, { action: "ready_for_review", sender: "User" }).hold).toBe(true);
	expect(decide(first, opened.state, { action: "ready_for_review", sender: "Bot" }).hold).toBe(true);
	expect(decide(first, opened.state, { action: "synchronize", sender: "User" }).hold).toBe(true);
	const released = decide(first, opened.state, { action: "ready_for_review", sender: "User" });
	expect(released.hold).toBe(false);
	expect(decide(first, released.state, { action: "synchronize", sender: "User" }).hold).toBe(false);
	expect(decide([...first, ...second], released.state, { action: "synchronize", sender: "User" }).open).toEqual(second);
});

test("the comment shows the sentence, the reason and a proposal, and carries the state", () => {
	const found = hits(proseLines("docs/a.md", "**確かめ方:** @someone に聞きます。"));
	const { state } = decide(found, { held: [], released: [] }, { action: "opened", sender: "User" });
	const body = comment(true, found, state);
	expect(body).toContain("`docs/a.md` 1行目");
	expect(body).toContain("修正案: **確認方法:**");
	expect(body).not.toContain("@someone");
	expect(readState(body)).toEqual(state);
	expect(body).toContain("Ready for review");
	const late = comment(true, found, state, 12);
	expect(late).toContain("#12 は確認の前に取り込まれました。");
	expect(late).not.toContain("Ready for review");
});
