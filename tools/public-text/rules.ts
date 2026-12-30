// What counts as AI-sounding text, and why. The Japanese rules follow the review guide the documentation is
// proofread with; each pattern is a wording a person would stop at, not a matter of taste.
// weight 2 flags a change by itself; weight 1 only adds up.
export type Rule = {
	id: string;
	lang: "ja" | "en";
	weight: 1 | 2;
	pattern: RegExp;
	why: string;
	hint: string;
	/** A mechanical rewrite, when one is safe enough to show as a proposal. */
	fix?: (sentence: string) => string;
};

export const RULES: Rule[] = [
	{
		id: "ja-dash", lang: "ja", weight: 2, pattern: /[—―]+|──+/,
		why: "日本語の文にダッシュを挟んでいる", hint: "2文に分けるか、補足を（）に入れる",
		fix: (s) => s.replace(/\s*(?:[—―]+|──+)\s*/g, "。"),
	},
	{
		id: "ja-preamble", lang: "ja", weight: 2,
		pattern: /結論から言うと|(?:重要|大切|大事)なのは|ポイントは、|以下にまとめ|本(?:記事|稿|ページ)では.{0,40}(?:紹介|解説|説明)し|見ていきましょう|と思ったことはありませんか/,
		why: "中身に入る前の予告", hint: "予告を消し、内容から書く",
	},
	{
		id: "ja-closer", lang: "ja", weight: 2,
		pattern: /参考になれば幸い|いかがでし(?:たか|たでしょうか)|ぜひ(?:一度)?(?:お)?試し|今後(?:の|が)[^。]{0,12}期待/,
		why: "決まり文句の締め", hint: "文ごと消す",
	},
	{
		id: "ja-contrast", lang: "ja", weight: 2,
		pattern: /単なる[^。]{1,40}(?:ではな|にとどまら)|だけではありません|だけにとどまら/,
		why: "「単なるXではなくY」の型", hint: "Yだけを書く",
	},
	{
		id: "ja-empty", lang: "ja", weight: 2,
		pattern: /シームレス|圧倒的|革新的|次世代の|再定義|深掘り|言語化|多角的|不可欠|に(?:他|ほか)なりません|正面から(?:扱|向き合)|包括的な/,
		why: "中身の分からない宣伝の言葉", hint: "誰の何がどう変わるかを普通の動詞で書く",
	},
	{
		id: "ja-metaphor", lang: "ja", weight: 2,
		pattern: /静かに(?:壊|失敗|消え|抜け)|地味に効|時間を溶か|テストが転|ログを吐|筋がいい|悲鳴を上げ|手触り/,
		why: "システムを人や物に見立てた比喩", hint: "何がどうなったかを書く",
	},
	{
		id: "ja-coined", lang: "ja", weight: 2,
		pattern: /確かめ(?:方|の|も|が|を(?!する))|(?<![見手素仕おりきけ立ち])直し(?:の|が(?:ひと|ふた|みっ)|を(?:名前|選|書)|は)|当たり方/,
		why: "動詞を無理に名詞にした言葉", hint: "「確認方法」「修正」のような普通の名詞か、動詞の文にする",
		fix: (s) => s.replace(/確かめ方/g, "確認方法").replace(/確かめ(?=の|も|が|を)/g, "確認").replace(/(?<![見手素仕おりきけ立ち])直し(?=の|が|を|は)/g, "修正"),
	},
	{
		id: "ja-literal", lang: "ja", weight: 2,
		pattern: /何かがうまくいきません|おっと[、！!]|続行してもよろしいですか|最初の[^。]{1,12}を作成しましょう/,
		why: "英語の決まり文句の直訳", hint: "起きたことと、次にする操作を書く",
	},
	{
		id: "ja-wordy", lang: "ja", weight: 1,
		pattern: /ことが可能(?:です|とな|になり)|ことができるようになり|を行うことができ|となっております/,
		why: "回りくどい言い方", hint: "「〜できます」「〜します」にする",
		fix: (s) => s.replace(/することが可能です/g, "できます").replace(/を行うことができます/g, "できます"),
	},
	{
		id: "en-vocabulary", lang: "en", weight: 2,
		pattern: /\b(?:delv(?:e|es|ing)|seamless(?:ly)?|leverag(?:e|es|ing)|cutting-edge|game-chang\w+|effortless(?:ly)?|supercharg\w+|revolutioni[sz]\w+|unleash\w*|state-of-the-art|tapestry|empower(?:s|ing)?)\b/i,
		why: "stock promotional word", hint: "say what it does with a plain verb",
	},
	{
		id: "en-filler", lang: "en", weight: 2,
		pattern: /\b(?:it(?:'|’)?s (?:worth|important to) not(?:e|ing)|in today(?:'|’)s|in conclusion|let(?:'|’)s dive|dive deep(?:er)?|look no further|whether you(?:'|’)re an?|at its core|say goodbye to)\b/i,
		why: "filler phrase", hint: "delete it and start with the content",
	},
	{
		id: "en-contrast", lang: "en", weight: 2,
		pattern: /\b(?:not (?:just|only|merely|simply)\b[^.;]{2,80}?(?:,|;|\bbut)\s*(?:but|it(?:'|’)s|also)|isn(?:'|’)t just)\b/i,
		why: "\"not just X but Y\" pattern", hint: "state Y",
	},
	{
		id: "en-dash", lang: "en", weight: 1, pattern: /\S\s*—\s*\S/,
		why: "em dash joining two clauses", hint: "use a colon, a comma or two sentences",
		fix: (s) => s.replace(/\s*—\s*/g, ": "),
	},
];

/** The total weight at which a change waits for a person. */
export const LIMIT = 2;
