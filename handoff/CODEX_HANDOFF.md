# Codex Handoff

更新日: 2026-06-10

## このアプリの目的

Local LLM Arena は、ローカル LLM や OpenAI 互換 API の出力を候補A/Bで横並び比較するための小さな Web アプリです。

現在の主目的は、単なる回答品質の比較だけではなく、プロンプト圧縮モデルの候補を評価することです。元のユーザー要求を圧縮した文章を Codex に渡し、その後の実装成果が元要求にどれだけ沿っているかを候補A/Bごとに記録します。

重視している評価観点は次の通りです。

- 圧縮後の文章だけを見て、Codex が元の意図どおりに作業できるか。
- 制約、禁止事項、出力形式、品質要求が圧縮で落ちていないか。
- Codex が作った成果物が実際に動き、修正負荷が小さいか。
- 見た目や雰囲気ではなく、元要求適合、機能完成度、正しさ、効率、保守性で比較できるか。

## 現在の構成

依存を増やさないシンプルな Node.js 18 以上のアプリです。

```text
.
├── codex-eval-output.schema.json
├── handoff
│   └── CODEX_HANDOFF.md
├── package.json
├── server.mjs
├── public
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── README.md
```

主な責務は次の通りです。

- `server.mjs`: 静的ファイル配信、LLM API への中継、モデル一覧取得、Codex CLI 採点の起動を担当する。
- `public/index.html`: 画面構造。候補設定、プロンプト、結果、Codex評価、履歴の各セクションを持つ。
- `public/styles.css`: 画面全体のレイアウトと操作パネルの見た目を担当する。
- `public/app.js`: UI状態、候補設定、比較実行、ブラインド表示、投票、履歴保存、Codex引き継ぎ評価を担当する。
- `codex-eval-output.schema.json`: Codex CLI に 1000 点評価 JSON を返させるための出力スキーマ。

## 起動と検証

通常起動:

```bash
npm start
```

標準の URL:

```text
http://127.0.0.1:4173
```

別ポートで起動する場合:

```powershell
$env:PORT=4180
npm start
```

このチェックアウトでは Git の所有者警告が出ることがあるため、Git 操作は次の形が安全です。

```powershell
git -c safe.directory='E:/!仮置き場/LllmArena' status
```

変更後の最低限の確認:

```powershell
node --check server.mjs
node --check public/app.js
node -e "JSON.parse(require('fs').readFileSync('package.json','utf8')); JSON.parse(require('fs').readFileSync('codex-eval-output.schema.json','utf8'))"
npm start
```

起動後は `http://127.0.0.1:4173/` が 200 を返すこと、壊れた URL `/%E0%A4%A` がプロセスを落とさず 400 を返すことを確認してください。

## LLM 候補と接続先

候補A/Bは同じ構造です。各候補にプロバイダー、ベースURL、モデル名、APIキー、Temperature、最大トークン数を設定します。

現在想定している候補は次の通りです。

- Ollama: `http://localhost:11434`
  - モデル一覧は `/api/tags` から取得する。
  - 推論は `/api/chat` に `stream: false` で投げる。
  - README 例では `llama3.1`, `qwen2.5`, `gemma2` を挙げているが、実際のモデルはユーザーのローカル環境に依存する。
- LM Studio: `http://localhost:1234/v1`
  - OpenAI 互換 API として扱う。
  - モデル一覧は `/models`、推論は `/chat/completions` を使う。
- llama.cpp server: `http://localhost:8080/v1`
  - OpenAI 互換 API モードで起動している前提。
- LocalAI, vLLM など:
  - `/v1/chat/completions` と `/v1/models` に対応していれば OpenAI 互換として利用できる。

APIキーは入力できるが、ブラウザの `localStorage` には保存しない方針です。

## 現在の主要機能

比較機能:

- 候補A/Bのモデル設定。
- Ollama、LM Studio、llama.cpp のプリセット。
- モデル一覧取得。
- 同一システムプロンプトとユーザープロンプトを候補A/Bへ送信。
- ブラインド表示時は左右表示をランダムに入れ替える。
- `モデル名を表示` でブラインド解除。
- `左が良い`、`引き分け`、`右が良い` の投票。
- 履歴の保存、JSON 書き出し、消去。

実行モード:

- `同時`: 候補A/Bへ同時にリクエストする。別サーバーや同時処理できる環境で、速度も含めて比較したい場合に使う。
- `逐次`: 候補Aを完了してから候補Bを実行する。1つの LM Studio で複数モデルを切り替える場合や、同時実行でメモリが厳しい場合に使う。

Codex 引き継ぎ評価:

- 左右結果を候補A/Bの引き継ぎ欄へ反映する。
- `A/Bを反映` で、完了済みの候補A/B結果をまとめて反映する。
- 候補ごとの引き継ぎ文をコピーする。
- 固定ルーブリック付きの評価依頼文をコピーする。
- 候補ごとの手動評価を記録する。
- 1000点満点の評価JSONを取り込む。
- 評価ジョブJSONを書き出す。
- Codex CLI が使える環境では、候補ごとまたは一括で自動採点する。
- `比較後に自動採点` をオンにすると、比較完了後に自動で採点を開始する。

## 1000点評価ルーブリック

固定配点は次の通りです。

- 原要求適合: 300点
- 機能完成度: 180点
- アプリ完成度: 150点
- 正しさ・バグ: 150点
- 効率・無駄の少なさ: 90点
- 保守性・検証性: 80点
- 圧縮忠実度: 50点

合計は必ず 1000 点です。圧縮文そのものの文章品質よりも、圧縮文を使った Codex の成果が元プロンプトに合っているかを優先します。

Codex CLI 自動採点では、`server.mjs` が `codex exec --ephemeral --sandbox read-only --output-schema codex-eval-output.schema.json` を起動します。評価は読み取り専用で実行される前提です。

## データ保存

ブラウザの `localStorage` に次の情報を保存します。

- 候補A/Bのプロバイダー、ベースURL、モデル名、Temperature、最大トークン数。
- ブラインド表示、実行モード、自動採点設定、タイムアウト。
- システムプロンプトとユーザープロンプト。
- 比較履歴、投票、応答本文、応答時間、Codex評価。

APIキーは保存しません。

履歴は最大 100 件に丸めています。履歴には応答本文も含まれるため、サイズが大きくなるモデル出力では注意してください。

## 実装上の注意

- サーバーは標準では `127.0.0.1` に bind する。`HOST` を変更して外部公開する場合は、ローカル用途前提の API 中継である点に注意する。
- 静的配信は public ディレクトリ外へ出ないように `relative()` で確認している。
- 壊れたパーセントエンコードは `decodeStaticPathname()` で 400 にする。ここを戻すと `/%E0%A4%A` で Node プロセスが落ちる。
- `normalizeMessages()` は空本文だけのメッセージを 400 にする。空配列を LLM 側へ流さない。
- Codex CLI の場所は `CODEX_EXEC_PATH` があればそれを優先し、なければ `%LOCALAPPDATA%\OpenAI\Codex\bin` から新しい `codex.exe` を探す。
- 自動採点は長時間かかる可能性がある。既定タイムアウトは 900000ms。
- フロントエンドは依存なしの素の HTML/CSS/JS。追加ライブラリは、明確な理由がある場合だけ検討する。

## 次に触るなら

優先度が高い改善候補:

- サーバー関数をテストしやすい形に分離し、`node:test` で API と静的配信の回帰テストを追加する。
- 評価結果の取り込み時にも `codex-eval-output.schema.json` 相当の検証を入れる。
- Codex 自動採点の進行状況、キャンセル、失敗時の再実行をより分かりやすくする。
- LocalAI、vLLM などのプリセットを UI に追加するか、OpenAI 互換プリセットを編集しやすくする。
- 履歴が大きくなった場合に、応答本文を含めるかどうかを選べるようにする。

変更時にまとめて更新すべき場所:

- 画面文言を変えたら `README.md` の操作説明も更新する。
- 1000点ルーブリックを変えたら `public/app.js` の `codexRubric`、`codex-eval-output.schema.json`、README、引き継ぎ文書をそろえる。
- 履歴の保存形式を変えたら、既存 `localStorage` との後方互換を考える。
- プロバイダーを増やす場合は、`server.mjs` の API 実装、`public/app.js` のプリセット/表示、README の接続例をそろえる。

## この引き継ぎ時点で含めた変更

- 同時実行と逐次実行の切り替え。
- 比較完了まで投票ボタンを無効化。
- 候補A/Bへの引き継ぎ欄一括反映。
- 候補ごとの Codex CLI 採点と一括採点。
- 比較後の自動 Codex 採点。
- 履歴への実行モード保存と表示。
- 履歴の空行を `innerHTML` ではなく DOM 構築に変更。
- 壊れた静的 URL でサーバーを落とさない防御。
- 空メッセージ本文の API バリデーション強化。

