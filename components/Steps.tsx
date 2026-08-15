const STEPS = ["メニュー", "スタイリスト", "日時", "お客様情報", "完了"] as const;

/**
 * 予約の進行状況
 *
 * 今どこにいて、あと何が残っているかを常に見せる。
 * 予約フォームは途中離脱が多く、「あと1画面」と分かるだけで完了率が変わる。
 */
export function Steps({ current }: { current: number }) {
  return (
    <ol className="steps" aria-label="予約の手順">
      {STEPS.map((label, i) => {
        const state =
          i === current ? "current" : i < current ? "done" : "todo";

        return (
          <li key={label} style={{ display: "contents" }}>
            <span
              className={`steps__item ${
                state === "current"
                  ? "steps__item--current"
                  : state === "done"
                    ? "steps__item--done"
                    : ""
              }`}
              aria-current={state === "current" ? "step" : undefined}
            >
              <span aria-hidden="true">{i + 1}</span>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <span className="steps__sep" aria-hidden="true">
                ›
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
