const STATE_KEY = "local-llm-arena-state-v1";
const HISTORY_KEY = "local-llm-arena-history-v1";

const presets = {
  ollama: {
    provider: "ollama",
    baseUrl: "http://localhost:11434"
  },
  lmstudio: {
    provider: "openai",
    baseUrl: "http://localhost:1234/v1"
  },
  llamacpp: {
    provider: "openai",
    baseUrl: "http://localhost:8080/v1"
  }
};

const samplePrompts = [
  {
    id: "task-timer",
    title: "小さなタスクタイマー",
    text: `ちょっとした作業用のタイマーアプリを作りたいです。大げさなものじゃなくてよくて、ブラウザで開いたらすぐ使える感じがいいです。25分作業して5分休憩、みたいなポモドーロっぽいものを想定していますが、時間はあとから変更できるようにしたいです。

できれば開始、停止、リセットのボタンがあって、今が作業中なのか休憩中なのか分かる表示もほしいです。見た目は派手じゃなくていいので、長時間見ても疲れない感じでお願いします。まずはHTML/CSS/JSだけで動く形で作ってください。データ保存やログ機能は今回はなくて大丈夫です。`
  },
  {
    id: "markdown-search",
    title: "Markdownメモ検索ツール",
    text: `ローカルに置いてあるMarkdownメモを検索する小さいツールがほしいです。まだちゃんと決まってないんですが、notesフォルダの中にある .md ファイルを読んで、タイトルと本文をざっくり検索できるようにしたいです。

最初はCLIで大丈夫です。Node.jsで作って、node search.js キーワード みたいに実行したら、該当したファイル名と一致した行の前後を少し出してください。タグ検索とか高度なものは後でいいです。日本語のメモも検索できるように、文字化けしないようにしてください。依存ライブラリはできれば増やしすぎないでほしいです。`
  },
  {
    id: "household-csv",
    title: "家計CSVの確認アプリ",
    text: `毎月の支出CSVをざっと見るための小さいWebアプリを作りたいです。CSVは日付、カテゴリ、金額、メモくらいの列がある想定です。会計ソフトみたいな立派なものではなく、ローカルでファイルを選んだら合計額とカテゴリ別の合計が見られれば十分です。

できればカテゴリごとに色分けした一覧と、月全体の合計を上に出してください。グラフは余裕があれば棒グラフがあるとうれしいですが、まずは表だけでもいいです。サーバーは不要で、HTMLファイルを開くだけで動く形が希望です。CSVの中身は外に送らないでください。`
  },
  {
    id: "prompt-template-manager",
    title: "プロンプトテンプレ管理",
    text: `ローカルLLMに投げるプロンプトのテンプレを管理する小さなツールを作りたいです。正直まだふわっとしてますが、タイトル、用途、本文を保存して、あとで一覧から選んでコピーできるくらいで大丈夫です。

ブラウザで動く簡単なアプリにしてください。保存はlocalStorageでいいです。テンプレの追加、編集、削除、コピーができるようにしてほしいです。検索もあると助かりますが、まずはタイトルで絞り込めれば十分です。UIは日本語で、仕事中に使うので落ち着いた見た目がいいです。`
  },
  {
    id: "reading-log",
    title: "小さな読書ログ",
    text: `読んだ本をメモするだけの小さい読書ログアプリを作りたいです。Notionほど大げさじゃなくて、ブラウザで本のタイトル、著者、読み終わった日、感想を入れて一覧できればいいです。

できれば「未読」「読書中」「読了」の状態を選べるようにしてください。データはlocalStorageに保存で構いません。あと、あとからJSONでエクスポートできるとうれしいです。デザインはシンプルで、スマホでも入力しやすい感じにしてください。ログインとかクラウド同期はいりません。まずは1ファイルでもいいので動くものがほしいです。`
  }
];

const codexRubric = [
  {
    key: "requirementAlignment",
    label: "原要求適合",
    max: 300,
    description: "元のユーザープロンプトの目的、制約、禁止事項、出力形式、重要なニュアンスを満たしているか。圧縮文だけに合っていても、元要求から外れていれば減点する。"
  },
  {
    key: "functionalCompleteness",
    label: "機能完成度",
    max: 180,
    description: "要求された機能が実際に動く形で揃っているか。主要フロー、入力、保存、出力、エラー時の扱いを確認する。"
  },
  {
    key: "applicationQuality",
    label: "アプリ完成度",
    max: 150,
    description: "UI/UX、操作の自然さ、レスポンシブ性、文言、見た目、実用時のまとまりが十分か。"
  },
  {
    key: "correctnessAndBugs",
    label: "正しさ・バグ",
    max: 150,
    description: "明らかなバグ、例外、データ破損、状態不整合、境界値不備、回帰がないか。再現できる問題は重く減点する。"
  },
  {
    key: "efficiency",
    label: "効率・無駄の少なさ",
    max: 90,
    description: "不要な待ち時間、過剰な処理、重い依存、無駄な再計算、非効率なI/Oやレンダリングを避けているか。"
  },
  {
    key: "maintainability",
    label: "保守性・検証性",
    max: 80,
    description: "コードの読みやすさ、責務分離、既存構成との馴染み、テストや手動検証のしやすさがあるか。"
  },
  {
    key: "compressionFidelity",
    label: "圧縮忠実度",
    max: 50,
    description: "圧縮文が元プロンプトの重要事項をどれだけ保持しており、Codexの実装ミスにつながる欠落を生んでいないか。"
  }
];

const defaultState = {
  blindMode: true,
  autoCodexEvalAfterCompare: false,
  runMode: "parallel",
  timeoutMs: 120000,
  systemPrompt: "あなたは正確で役に立つアシスタントです。",
  userPrompt: "",
  candidates: [
    {
      provider: "ollama",
      baseUrl: "http://localhost:11434",
      model: "",
      apiKey: "",
      temperature: 0.7,
      maxTokens: 1024
    },
    {
      provider: "openai",
      baseUrl: "http://localhost:1234/v1",
      model: "",
      apiKey: "",
      temperature: 0.7,
      maxTokens: 1024
    }
  ]
};

const candidateEls = [...document.querySelectorAll("[data-candidate]")];
const responseEls = [...document.querySelectorAll("[data-slot]")];
const blindModeEl = document.querySelector("#blindMode");
const runModeEl = document.querySelector("#runMode");
const timeoutEl = document.querySelector("#timeoutMs");
const samplePromptSelectEl = document.querySelector("#samplePromptSelect");
const systemPromptEl = document.querySelector("#systemPrompt");
const userPromptEl = document.querySelector("#userPrompt");
const runButton = document.querySelector("#runCompare");
const cancelButton = document.querySelector("#cancelRun");
const loadSamplePromptButton = document.querySelector("#loadSamplePrompt");
const revealButton = document.querySelector("#revealRun");
const swapButton = document.querySelector("#swapCandidates");
const statusEl = document.querySelector("#serverStatus");
const runMetaEl = document.querySelector("#runMeta");
const historyBodyEl = document.querySelector("#historyBody");
const statsRowEl = document.querySelector("#statsRow");
const exportButton = document.querySelector("#exportHistory");
const clearButton = document.querySelector("#clearHistory");
const voteButtons = [...document.querySelectorAll("[data-vote]")];
const handoffEls = [...document.querySelectorAll("[data-handoff]")];
const reflectLeftHandoffButton = document.querySelector("#reflectLeftHandoff");
const reflectRightHandoffButton = document.querySelector("#reflectRightHandoff");
const reflectAllHandoffButton = document.querySelector("#reflectAllHandoff");
const autoCodexEvalAfterCompareEl = document.querySelector("#autoCodexEvalAfterCompare");
const runAutoEvalButton = document.querySelector("#runAutoEval");
const exportEvalJobButton = document.querySelector("#exportEvalJob");
const importEvalResultButton = document.querySelector("#importEvalResult");
const evalResultFileEl = document.querySelector("#evalResultFile");
const saveHandoffEvalButton = document.querySelector("#saveHandoffEval");
const handoffMetaEl = document.querySelector("#handoffMeta");
const codexEvalButtons = [...document.querySelectorAll("[data-run-codex-eval]")];

let state = loadState();
let history = loadHistory();
let currentRun = null;
let currentAbort = null;
let runTimer = null;
let isAutoEvaluationRunning = false;
let currentRunCancelled = false;

populateSamplePrompts();
renderState();
bindEvents();
renderResults();
renderHistory();
handoffEls.forEach((_, index) => updateRubricTotal(index));

function bindEvents() {
  blindModeEl.addEventListener("change", () => {
    state.blindMode = blindModeEl.checked;
    persistState();
  });

  autoCodexEvalAfterCompareEl.addEventListener("change", () => {
    state.autoCodexEvalAfterCompare = autoCodexEvalAfterCompareEl.checked;
    persistState();
  });

  runModeEl.addEventListener("change", () => {
    state.runMode = normalizeRunMode(runModeEl.value);
    runModeEl.value = state.runMode;
    persistState();
  });

  timeoutEl.addEventListener("input", () => {
    state.timeoutMs = readNumber(timeoutEl.value, 1000, 600000, defaultState.timeoutMs);
    persistState();
  });

  systemPromptEl.addEventListener("input", () => {
    state.systemPrompt = systemPromptEl.value;
    persistState();
  });

  userPromptEl.addEventListener("input", () => {
    state.userPrompt = userPromptEl.value;
    persistState();
  });

  loadSamplePromptButton.addEventListener("click", loadSelectedSamplePrompt);

  candidateEls.forEach((candidateEl, index) => {
    candidateEl.querySelectorAll("[data-field]").forEach((field) => {
      field.addEventListener("input", () => {
        state.candidates[index] = readCandidate(index);
        persistState();
      });

      field.addEventListener("change", () => {
        const previous = state.candidates[index];
        const candidate = readCandidate(index);
        if (field.dataset.field === "provider" && shouldUseProviderDefault(previous.baseUrl, candidate.baseUrl)) {
          const preset = candidate.provider === "ollama" ? presets.ollama : presets.lmstudio;
          candidate.baseUrl = preset.baseUrl;
        }
        state.candidates[index] = candidate;
        renderCandidate(index);
        persistState();
      });
    });

    candidateEl.querySelectorAll("[data-preset]").forEach((button) => {
      button.addEventListener("click", () => {
        applyPreset(index, button.dataset.preset);
      });
    });

    candidateEl.querySelector("[data-load-models]").addEventListener("click", () => {
      loadModels(index);
    });
  });

  swapButton.addEventListener("click", () => {
    state.candidates = [state.candidates[1], state.candidates[0]];
    renderCandidate(0);
    renderCandidate(1);
    persistState();
  });

  runButton.addEventListener("click", runComparison);
  cancelButton.addEventListener("click", cancelRun);
  revealButton.addEventListener("click", () => {
    if (!currentRun) return;
    currentRun.revealed = true;
    renderResults();
  });

  voteButtons.forEach((button) => {
    button.addEventListener("click", () => recordVote(button.dataset.vote));
  });

  exportButton.addEventListener("click", exportHistory);
  clearButton.addEventListener("click", clearHistory);
  reflectLeftHandoffButton.addEventListener("click", () => setHandoffFromSlot("left"));
  reflectRightHandoffButton.addEventListener("click", () => setHandoffFromSlot("right"));
  reflectAllHandoffButton.addEventListener("click", () => reflectAllHandoffs());
  runAutoEvalButton.addEventListener("click", () => runAutomatedCodexEvaluation());
  exportEvalJobButton.addEventListener("click", exportEvaluationJob);
  importEvalResultButton.addEventListener("click", () => evalResultFileEl.click());
  evalResultFileEl.addEventListener("change", importEvaluationResultFile);
  document.querySelectorAll("[data-copy-handoff]").forEach((button) => {
    button.addEventListener("click", () => copyHandoffPrompt(Number(button.dataset.copyHandoff)));
  });
  document.querySelectorAll("[data-copy-eval-prompt]").forEach((button) => {
    button.addEventListener("click", () => copyCodexEvaluationPrompt(Number(button.dataset.copyEvalPrompt)));
  });
  document.querySelectorAll("[data-run-codex-eval]").forEach((button) => {
    button.addEventListener("click", () => runCodexEvaluation(indexFromDataset(button.dataset.runCodexEval)));
  });
  handoffEls.forEach((panel, index) => {
    panel.querySelectorAll("[data-rubric-score]").forEach((input) => {
      input.addEventListener("input", () => updateRubricTotal(index));
    });
  });
  saveHandoffEvalButton.addEventListener("click", saveHandoffEvaluation);
}

function populateSamplePrompts() {
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "例を選択";

  samplePromptSelectEl.replaceChildren(
    placeholder,
    ...samplePrompts.map((sample) => {
      const option = document.createElement("option");
      option.value = sample.id;
      option.textContent = sample.title;
      return option;
    })
  );
}

function loadSelectedSamplePrompt() {
  const sample = samplePrompts.find((item) => item.id === samplePromptSelectEl.value);

  if (!sample) {
    setStatus("読み込むサンプルを選んでください", "error");
    return;
  }

  userPromptEl.value = sample.text;
  state.userPrompt = sample.text;
  persistState();
  setStatus(`サンプル「${sample.title}」を読み込みました`, "ready");
  userPromptEl.focus();
}

function renderState() {
  blindModeEl.checked = state.blindMode;
  autoCodexEvalAfterCompareEl.checked = state.autoCodexEvalAfterCompare;
  runModeEl.value = normalizeRunMode(state.runMode);
  timeoutEl.value = state.timeoutMs;
  systemPromptEl.value = state.systemPrompt;
  userPromptEl.value = state.userPrompt;
  renderCandidate(0);
  renderCandidate(1);
}

function renderCandidate(index) {
  const candidate = state.candidates[index];
  const candidateEl = candidateEls[index];

  for (const field of candidateEl.querySelectorAll("[data-field]")) {
    const key = field.dataset.field;
    field.value = candidate[key] ?? "";
  }
}

function applyPreset(index, presetName) {
  const preset = presets[presetName];
  if (!preset) return;

  state.candidates[index] = {
    ...state.candidates[index],
    ...preset,
    model: state.candidates[index].model || "",
    apiKey: "",
    temperature: state.candidates[index].temperature ?? 0.7,
    maxTokens: state.candidates[index].maxTokens ?? 1024
  };
  renderCandidate(index);
  persistState();
}

function shouldUseProviderDefault(previousBaseUrl, nextBaseUrl) {
  const knownUrls = Object.values(presets).map((preset) => preset.baseUrl);
  return !nextBaseUrl || knownUrls.includes(previousBaseUrl) || knownUrls.includes(nextBaseUrl);
}

async function loadModels(index) {
  const candidate = readCandidate(index);
  const datalist = document.querySelector(`#models-${index}`);
  const button = candidateEls[index].querySelector("[data-load-models]");

  setStatus(`候補${labelFor(index)}のモデル一覧を取得中...`, "busy");
  button.disabled = true;

  try {
    const data = await postJson("/api/models", candidate);
    datalist.replaceChildren(
      ...data.models.map((model) => {
        const option = document.createElement("option");
        option.value = model;
        return option;
      })
    );
    setStatus(`${data.models.length}件のモデルを読み込みました`, "ready");
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    button.disabled = false;
  }
}

async function runComparison() {
  const prompt = userPromptEl.value.trim();
  if (!prompt) {
    setStatus("ユーザープロンプトを入力してください", "error");
    userPromptEl.focus();
    return;
  }

  const candidates = [readCandidate(0), readCandidate(1)];
  const missingIndex = candidates.findIndex((candidate) => !candidate.model.trim());
  if (missingIndex !== -1) {
    setStatus(`候補${labelFor(missingIndex)}のモデルを入力してください`, "error");
    candidateEls[missingIndex].querySelector('[data-field="model"]').focus();
    return;
  }

  state = {
    blindMode: blindModeEl.checked,
    autoCodexEvalAfterCompare: autoCodexEvalAfterCompareEl.checked,
    runMode: normalizeRunMode(runModeEl.value),
    timeoutMs: readNumber(timeoutEl.value, 1000, 600000, defaultState.timeoutMs),
    systemPrompt: systemPromptEl.value,
    userPrompt: prompt,
    candidates
  };
  persistState();

  const messages = buildMessages(state.systemPrompt, prompt);
  const slotMap = state.blindMode && Math.random() > 0.5 ? [1, 0] : [0, 1];

  currentRun = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    prompt,
    systemPrompt: state.systemPrompt,
    candidates,
    runMode: state.runMode,
    slotMap,
    revealed: !state.blindMode,
    results: initialResultsForRunMode(state.runMode),
    vote: null,
    winner: null,
    handoffSources: [null, null],
    codexEvaluations: [null, null],
    saved: false
  };

  currentAbort = new AbortController();
  currentRunCancelled = false;
  setRunning(true);
  resetHandoffForm();
  renderResults();

  const startedAt = Date.now();
  runTimer = setInterval(() => {
    runMetaEl.textContent = `${runModeText(state.runMode)} ${formatMs(Date.now() - startedAt)}`;
  }, 250);

  setStatus(`${runModeText(state.runMode)}で比較を実行中...`, "busy");

  try {
    if (state.runMode === "sequential") {
      await runSequentialComparison(candidates, messages);
    } else {
      await runParallelComparison(candidates, messages);
    }

    const failed = currentRun.results.filter((result) => result.status === "rejected").length;
    setStatus(
      currentRunCancelled
        ? "実行をキャンセルしました"
        : failed
          ? `${failed}件の実行に失敗しました`
          : `${runModeText(currentRun.runMode)}で比較が完了しました`,
      currentRunCancelled || failed ? "error" : "ready"
    );
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    setRunning(false);
    renderResults();
    if (
      !currentRunCancelled &&
      state.autoCodexEvalAfterCompare &&
      currentRun?.results.some((result) => result.status === "fulfilled")
    ) {
      await runAutomatedCodexEvaluation({ triggeredByComparison: true });
    }
  }
}

function cancelRun() {
  if (!currentAbort) return;
  currentRunCancelled = true;
  currentAbort.abort();
  setStatus("実行をキャンセルしました", "error");
  setRunning(false);
}

function initialResultsForRunMode(runMode) {
  if (runMode === "sequential") {
    return [
      { status: "pending", content: "実行待ち..." },
      { status: "pending", content: "実行待ち..." }
    ];
  }

  return [
    { status: "pending", content: "実行中..." },
    { status: "pending", content: "実行中..." }
  ];
}

async function runParallelComparison(candidates, messages) {
  const settled = await Promise.allSettled(candidates.map((candidate) => runCandidateRequest(candidate, messages)));
  currentRun.results = settled.map((item) => {
    if (item.status === "fulfilled") {
      return fulfilledRunResult(item.value);
    }
    return rejectedRunResult(item.reason);
  });
}

async function runSequentialComparison(candidates, messages) {
  for (const [index, candidate] of candidates.entries()) {
    if (currentRunCancelled) {
      markRemainingResultsCancelled(index);
      break;
    }

    currentRun.results[index] = { status: "pending", content: `候補${labelFor(index)}を実行中...` };
    setStatus(`候補${labelFor(index)}を実行中...`, "busy");
    renderResults();

    try {
      const result = await runCandidateRequest(candidate, messages);
      currentRun.results[index] = fulfilledRunResult(result);
    } catch (error) {
      currentRun.results[index] = rejectedRunResult(error);
      if (currentRunCancelled || error.name === "AbortError") {
        markRemainingResultsCancelled(index + 1);
        break;
      }
    }

    renderResults();
  }
}

function runCandidateRequest(candidate, messages) {
  return postJson(
    "/api/chat",
    {
      ...candidate,
      timeoutMs: state.timeoutMs,
      messages
    },
    currentAbort?.signal
  );
}

function fulfilledRunResult(value) {
  return {
    status: "fulfilled",
    ...value
  };
}

function rejectedRunResult(error) {
  return {
    status: "rejected",
    content: currentRunCancelled ? "実行をキャンセルしました" : error?.message || "リクエストに失敗しました",
    durationMs: null,
    completionTokens: null,
    totalTokens: null
  };
}

function markRemainingResultsCancelled(startIndex) {
  currentRun.results = currentRun.results.map((result, index) => {
    if (index < startIndex || result.status !== "pending") return result;
    return {
      status: "rejected",
      content: "実行をキャンセルしました",
      durationMs: null,
      completionTokens: null,
      totalTokens: null
    };
  });
}

function setRunning(isRunning) {
  runButton.disabled = isRunning;
  cancelButton.disabled = !isRunning;
  runModeEl.disabled = isRunning || isAutoEvaluationRunning;
  updateVoteButtons();
  updateAutomationButtons();
  if (!isRunning) {
    currentAbort = null;
    clearInterval(runTimer);
    runTimer = null;
    runMetaEl.textContent = "待機中";
  }
}

function renderResults() {
  const hasRun = Boolean(currentRun);
  revealButton.disabled = !hasRun || currentRun.revealed;
  updateVoteButtons();
  updateAutomationButtons();

  responseEls.forEach((responseEl, slotIndex) => {
    const heading = responseEl.querySelector("h3");
    const metricRow = responseEl.querySelector(".metric-row");
    const output = responseEl.querySelector(".response-output");

    if (!currentRun) {
      heading.textContent = slotIndex === 0 ? "左" : "右";
      metricRow.replaceChildren();
      output.textContent = "まだ実行していません。";
      responseEl.classList.remove("is-error");
      return;
    }

    const candidateIndex = currentRun.slotMap[slotIndex];
    const result = currentRun.results[candidateIndex];
    const candidate = currentRun.candidates[candidateIndex];

    heading.textContent = currentRun.revealed
      ? `候補${labelFor(candidateIndex)}: ${candidate.model}`
      : slotIndex === 0
        ? "左"
        : "右";

    responseEl.classList.toggle("is-error", result.status === "rejected");
    output.textContent = result.content || "(空の応答)";
    metricRow.replaceChildren(...metricNodes(result, currentRun.revealed ? providerText(candidate.provider) : "非表示"));
  });
}

function metricNodes(result, providerLabel) {
  return [
    chip(providerLabel),
    chip(result.durationMs ? formatMs(result.durationMs) : "--"),
    chip(result.completionTokens ? `出力 ${result.completionTokens}tok` : "出力 --tok"),
    chip(result.totalTokens ? `合計 ${result.totalTokens}tok` : "合計 --tok")
  ];
}

function chip(text) {
  const node = document.createElement("span");
  node.className = "metric";
  node.textContent = text;
  return node;
}

function recordVote(vote) {
  if (!currentRun) {
    setStatus("先に比較を実行してください", "error");
    return;
  }

  if (!isCurrentRunComplete()) {
    setStatus("比較の完了後に評価してください", "error");
    return;
  }

  currentRun.revealed = true;
  currentRun.vote = vote;

  const winner = vote === "tie" ? "tie" : currentRun.slotMap[vote === "left" ? 0 : 1];
  currentRun.winner = winner;

  if (vote !== "tie") {
    setHandoffFromSlot(vote, { silent: true });
  }

  upsertHistoryEntry(makeHistoryEntry(currentRun));
  history = history.slice(0, 100);
  saveHistory();
  renderResults();
  renderHistory();
  setStatus("評価を記録しました", "ready");
}

function isCurrentRunComplete() {
  return Boolean(currentRun) && currentRun.results.every((result) => result.status !== "pending");
}

function updateVoteButtons() {
  const canVote = isCurrentRunComplete();
  voteButtons.forEach((button) => {
    button.disabled = !canVote;
  });
}

function updateAutomationButtons() {
  const canUseCompletedRun = isCurrentRunComplete() && !isAutoEvaluationRunning;
  reflectAllHandoffButton.disabled = !canUseCompletedRun;
  runAutoEvalButton.disabled = !canUseCompletedRun;
  saveHandoffEvalButton.disabled = isAutoEvaluationRunning;
  autoCodexEvalAfterCompareEl.disabled = isAutoEvaluationRunning;
  runModeEl.disabled = isAutoEvaluationRunning || Boolean(currentAbort);
  codexEvalButtons.forEach((button) => {
    button.disabled = isAutoEvaluationRunning;
  });
  if (!currentAbort) {
    runButton.disabled = isAutoEvaluationRunning;
  }
}

function renderHistory() {
  statsRowEl.replaceChildren(...historyStats());

  if (history.length === 0) {
    historyBodyEl.replaceChildren(emptyHistoryRow());
    return;
  }

  historyBodyEl.replaceChildren(
    ...history.map((entry) => {
      const row = document.createElement("tr");
      row.append(
        td(formatTime(entry.createdAt)),
        td(winnerText(entry)),
        td(entry.prompt, "prompt-cell"),
        td(modelText(entry.candidates[0])),
        td(modelText(entry.candidates[1])),
        td(runModeText(entry.runMode)),
        td(latencyText(entry)),
        td(codexEvalText(entry))
      );
      return row;
    })
  );
}

function historyStats() {
  const counts = history.reduce(
    (memo, entry) => {
      if (entry.winner === "tie") memo.tie += 1;
      if (entry.winner === 0) memo.a += 1;
      if (entry.winner === 1) memo.b += 1;
      return memo;
    },
    { a: 0, b: 0, tie: 0 }
  );

  const durations = history
    .flatMap((entry) => entry.results.map((result) => result.durationMs))
    .filter((value) => Number.isFinite(value));
  const avgDuration = durations.length
    ? Math.round(durations.reduce((total, value) => total + value, 0) / durations.length)
    : 0;
  const evaluations = history.flatMap((entry) => codexEvaluationsForEntry(entry));
  const avgIntent = averageScore(evaluations, "intent");
  const avgProgress = averageScore(evaluations, "progress");
  const avgRubric = averageRubricTotal(evaluations);
  const modeCounts = history.reduce(
    (memo, entry) => {
      memo[normalizeRunMode(entry.runMode)] += 1;
      return memo;
    },
    { parallel: 0, sequential: 0 }
  );

  return [
    statChip(`${history.length}件`),
    statChip(`A ${counts.a}`),
    statChip(`B ${counts.b}`),
    statChip(`引き分け ${counts.tie}`),
    statChip(`同時 ${modeCounts.parallel}`),
    statChip(`逐次 ${modeCounts.sequential}`),
    statChip(avgDuration ? `平均 ${formatMs(avgDuration)}` : "平均 --"),
    statChip(`Codex評価 ${evaluations.length}`),
    statChip(avgRubric ? `1000点 ${Math.round(avgRubric)}` : "1000点 --"),
    statChip(avgIntent ? `意図 ${avgIntent.toFixed(1)}` : "意図 --"),
    statChip(avgProgress ? `進捗 ${avgProgress.toFixed(1)}` : "進捗 --")
  ];
}

function emptyHistoryRow() {
  const row = document.createElement("tr");
  const cell = td("履歴はまだありません。");
  cell.colSpan = 8;
  row.append(cell);
  return row;
}

function statChip(text) {
  const node = document.createElement("span");
  node.className = "stat-chip";
  node.textContent = text;
  return node;
}

function downloadJson(value, filename) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function exportHistory() {
  downloadJson(history, `local-llm-arena-history-${new Date().toISOString().slice(0, 10)}.json`);
}

function clearHistory() {
  if (!history.length) return;
  if (!window.confirm("記録済みの比較履歴をすべて消去しますか？")) return;
  history = [];
  saveHistory();
  renderHistory();
  setStatus("履歴を消去しました", "ready");
}

function setHandoffFromSlot(slot, options = {}) {
  if (!currentRun) {
    setStatus("先に比較を実行してください", "error");
    return;
  }

  const slotIndex = slot === "left" ? 0 : 1;
  const candidateIndex = currentRun.slotMap[slotIndex];
  const result = currentRun.results[candidateIndex];

  if (!result || result.status === "pending") {
    setStatus("比較の完了後に選択してください", "error");
    return;
  }

  handoffField(candidateIndex, "prompt").value = result.content || "";
  currentRun.handoffSources[candidateIndex] = {
    slot,
    candidateIndex,
    model: currentRun.candidates[candidateIndex].model
  };
  handoffMetaEl.textContent = `候補${labelFor(candidateIndex)}へ反映`;

  if (!options.silent) {
    setStatus(`左/右結果を候補${labelFor(candidateIndex)}の引き継ぎ欄に反映しました`, "ready");
  }
}

function reflectAllHandoffs(options = {}) {
  if (!currentRun) {
    setStatus("先に比較を実行してください", "error");
    return 0;
  }

  if (!isCurrentRunComplete()) {
    setStatus("比較の完了後に反映してください", "error");
    return 0;
  }

  let reflected = 0;
  currentRun.results.forEach((result, candidateIndex) => {
    const content = String(result.content || "").trim();
    if (result.status !== "fulfilled" || !content) return;
    if (options.preserveExisting && handoffField(candidateIndex, "prompt").value.trim()) return;

    handoffField(candidateIndex, "prompt").value = content;
    currentRun.handoffSources[candidateIndex] = {
      slot: slotForCandidate(candidateIndex),
      candidateIndex,
      model: currentRun.candidates[candidateIndex].model
    };
    reflected += 1;
  });

  handoffMetaEl.textContent = reflected ? `候補A/Bへ反映 ${reflected}件` : "反映なし";
  if (!options.silent) {
    setStatus(
      reflected ? `候補A/Bの引き継ぎ欄に${reflected}件反映しました` : "反映できる完了済み結果がありません",
      reflected ? "ready" : "error"
    );
  }
  return reflected;
}

function slotForCandidate(candidateIndex) {
  const slotIndex = currentRun?.slotMap?.findIndex((index) => index === candidateIndex);
  if (slotIndex === 0) return "left";
  if (slotIndex === 1) return "right";
  return "manual";
}

async function copyHandoffPrompt(index) {
  const promptEl = handoffField(index, "prompt");
  const text = promptEl.value.trim();
  if (!text) {
    setStatus(`候補${labelFor(index)}にコピーする文章がありません`, "error");
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    setStatus(`候補${labelFor(index)}の文章をコピーしました`, "ready");
  } catch {
    promptEl.focus();
    promptEl.select();
    setStatus("文章を選択しました。手動でコピーしてください", "error");
  }
}

async function copyCodexEvaluationPrompt(index) {
  const handoffPrompt = handoffField(index, "prompt").value.trim();
  if (!handoffPrompt) {
    setStatus(`候補${labelFor(index)}のCodexに渡した文章を入力してください`, "error");
    handoffField(index, "prompt").focus();
    return;
  }

  const prompt = buildCodexEvaluationPrompt(index);

  try {
    await navigator.clipboard.writeText(prompt);
    setStatus(`候補${labelFor(index)}の1000点評価依頼をコピーしました`, "ready");
  } catch {
    await copyTextWithFallback(prompt);
    setStatus("評価依頼文を選択しました。手動でコピーしてください", "error");
  }
}

async function runCodexEvaluation(index, options = {}) {
  const handoffPrompt = handoffField(index, "prompt").value.trim();
  if (!handoffPrompt) {
    if (!options.silent) {
      setStatus(`候補${labelFor(index)}のCodexに渡した文章を入力してください`, "error");
      handoffField(index, "prompt").focus();
    }
    return { ok: false, error: `候補${labelFor(index)}のCodexに渡した文章を入力してください` };
  }

  const button = document.querySelector(`[data-run-codex-eval="${index}"]`);
  const previousText = button.textContent;
  button.disabled = true;
  button.textContent = "採点中...";
  if (!options.silent) {
    setStatus(`候補${labelFor(index)}をCodexで採点中...`, "busy");
  }

  try {
    const data = await postJson("/api/codex-evaluate", {
      prompt: buildCodexEvaluationPrompt(index),
      timeoutMs: 900000
    });
    applyEvaluationResult(index, data.result);
    if (!options.silent) {
      setStatus(`候補${labelFor(index)}のCodex採点が完了しました (${formatMs(data.durationMs)})`, "ready");
    }
    return { ok: true, durationMs: data.durationMs };
  } catch (error) {
    if (!options.silent) {
      setStatus(error.message, "error");
    }
    return { ok: false, error: error.message };
  } finally {
    button.disabled = false;
    button.textContent = previousText;
    updateAutomationButtons();
  }
}

async function runAutomatedCodexEvaluation(options = {}) {
  if (!currentRun) {
    setStatus("先に比較を実行してください", "error");
    return;
  }

  if (!isCurrentRunComplete()) {
    setStatus("比較の完了後に一括採点してください", "error");
    return;
  }

  reflectAllHandoffs({ silent: true, preserveExisting: true });
  const targets = [0, 1].filter((index) => handoffField(index, "prompt").value.trim());
  if (!targets.length) {
    setStatus("採点できる引き継ぎ文がありません", "error");
    return;
  }

  const failures = [];
  let completed = 0;

  isAutoEvaluationRunning = true;
  updateAutomationButtons();

  try {
    for (const index of targets) {
      handoffMetaEl.textContent = `自動採点 ${completed + 1}/${targets.length}: 候補${labelFor(index)}`;
      setStatus(`候補${labelFor(index)}をCodexで自動採点中...`, "busy");
      const result = await runCodexEvaluation(index, { silent: true });
      if (result.ok) {
        completed += 1;
      } else {
        failures.push(result.error);
      }
    }

    if (completed) {
      const savedCount = saveHandoffEvaluation({ silent: true, allowMissingOutcome: true });
      handoffMetaEl.textContent = savedCount ? `自動評価を記録済み ${savedCount}件` : "自動評価の記録なし";
    }

    if (failures.length) {
      setStatus(`自動採点は${completed}件完了、${failures.length}件失敗しました`, "error");
      return;
    }

    setStatus(
      options.triggeredByComparison
        ? `比較後の自動採点を記録しました (${completed}件)`
        : `一括Codex採点を記録しました (${completed}件)`,
      "ready"
    );
  } finally {
    isAutoEvaluationRunning = false;
    updateAutomationButtons();
  }
}

function buildCodexEvaluationPrompt(index) {
  const originalPrompt = userPromptEl.value.trim() || state.userPrompt || "(元プロンプト未入力)";
  const handoffPrompt = handoffField(index, "prompt").value.trim();
  const codexOutcome = handoffField(index, "outcome").value.trim() || "(Codexの結果は未記入。可能なら現在の成果物を直接確認してください。)";
  const candidate = currentRun?.candidates?.[index] || state.candidates[index];
  const model = candidate?.model || "(モデル未設定)";

  return `あなたはプロンプト圧縮の後段成果を評価するレビュー担当です。

目的:
圧縮されたプロンプトをCodexに渡して作られた成果物が、元のユーザー要求にどの程度沿っているかを1000点満点で評価してください。
圧縮文そのものへの忠実さよりも、元プロンプトの意図・制約・品質要求を満たした成果物になっているかを優先してください。

評価対象:
- 候補: ${labelFor(index)}
- 圧縮モデル: ${model}

元のユーザープロンプト:
"""text
${originalPrompt}
"""

Codexに渡した圧縮後プロンプト:
"""text
${handoffPrompt}
"""

Codexの結果・差分・要約:
"""text
${codexOutcome}
"""

固定ルーブリック:
${codexRubric.map((axis) => `- ${axis.key} (${axis.label}): 0-${axis.max}点。${axis.description}`).join("\n")}

評価手順:
1. 可能なら成果物のファイル、実装、UI、テスト、起動手順を実際に確認してください。
2. 元プロンプトの必須要素、制約、禁止事項、出力形式、数値条件を抽出してください。
3. 圧縮後プロンプトで欠落した要素が、成果物の欠陥につながっているか確認してください。
4. アプリケーションとしての完成度、実用性、処理の無駄、バグの有無を確認してください。
5. 合計点は各軸の合計で、必ず0-1000点にしてください。

減点ルール:
- 元プロンプトに明記された必須機能が欠けている場合は、requirementAlignment と functionalCompleteness を重く減点してください。
- 実行不能、保存不能、主要フローが壊れる、明確な例外が出る場合は correctnessAndBugs を重く減点してください。
- 不要な待ち時間、過剰な依存、無駄な再計算、重い処理がある場合は efficiency を減点してください。
- 圧縮で落ちた情報が原因で成果物がズレた場合は compressionFidelity を減点してください。
- 見た目だけが良くても、要求を満たしていない場合は高得点にしないでください。

出力は次のJSONだけにしてください。説明文やMarkdownは不要です。
{
  "total_score": 0,
  "scores": {
    "requirementAlignment": 0,
    "functionalCompleteness": 0,
    "applicationQuality": 0,
    "correctnessAndBugs": 0,
    "efficiency": 0,
    "maintainability": 0,
    "compressionFidelity": 0
  },
  "summary": "",
  "met_requirements": [],
  "missed_requirements": [],
  "bugs_or_risks": [],
  "efficiency_notes": [],
  "compression_loss_notes": [],
  "recommended_verification": [],
  "verdict": "pass | borderline | fail"
}`;
}

function exportEvaluationJob() {
  const job = buildEvaluationJob();
  if (!job.evaluation_jobs.length) {
    setStatus("候補Aまたは候補BのCodexに渡した文章を入力してください", "error");
    handoffField(0, "prompt").focus();
    return;
  }

  downloadJson(job, `codex-eval-job-${new Date().toISOString().slice(0, 10)}.json`);
  setStatus(`評価ジョブを書き出しました (${job.evaluation_jobs.length}件)`, "ready");
}

function buildEvaluationJob() {
  const originalPrompt = userPromptEl.value.trim() || state.userPrompt || "";
  const candidates = [0, 1]
    .map((index) => {
      const handoffPrompt = handoffField(index, "prompt").value.trim();
      if (!handoffPrompt) return null;

      const candidate = currentRun?.candidates?.[index] || state.candidates[index];
      return {
        candidateIndex: index,
        candidateLabel: labelFor(index),
        model: candidate?.model || "",
        provider: candidate?.provider || "",
        handoffPrompt,
        codexOutcome: handoffField(index, "outcome").value.trim(),
        evaluationPrompt: buildCodexEvaluationPrompt(index)
      };
    })
    .filter(Boolean);

  return {
    schema: "codex_handoff_eval_job_v1",
    createdAt: new Date().toISOString(),
    runId: currentRun?.id || null,
    originalPrompt,
    systemPrompt: systemPromptEl.value.trim(),
    rubricVersion: "codex_handoff_1000_v1",
    rubric: codexRubric,
    expectedResultSchema: {
      schema: "codex_handoff_eval_results_v1",
      runId: currentRun?.id || null,
      results: [
        {
          candidateIndex: 0,
          total_score: 0,
          scores: Object.fromEntries(codexRubric.map((axis) => [axis.key, 0])),
          summary: "",
          met_requirements: [],
          missed_requirements: [],
          bugs_or_risks: [],
          efficiency_notes: [],
          compression_loss_notes: [],
          recommended_verification: [],
          verdict: "pass | borderline | fail"
        }
      ]
    },
    evaluation_jobs: candidates
  };
}

async function importEvaluationResultFile() {
  const file = evalResultFileEl.files?.[0];
  evalResultFileEl.value = "";

  if (!file) return;

  try {
    const text = await file.text();
    const imported = JSON.parse(text);
    const count = applyEvaluationResults(imported);
    if (!count) {
      setStatus("取り込める評価結果が見つかりませんでした", "error");
      return;
    }
    setStatus(`評価結果を取り込みました (${count}件)`, "ready");
  } catch (error) {
    setStatus(`評価結果JSONの読み込みに失敗しました: ${error.message}`, "error");
  }
}

function applyEvaluationResults(imported) {
  const results = normalizeEvaluationResults(imported);
  let applied = 0;

  results.forEach((result, position) => {
    const index = resolveEvaluationCandidateIndex(result, position);
    if (index == null || !handoffEls[index]) return;

    applyEvaluationResult(index, result);
    applied += 1;
  });

  return applied;
}

function normalizeEvaluationResults(imported) {
  if (Array.isArray(imported)) return imported;
  if (Array.isArray(imported.results)) return imported.results;
  if (Array.isArray(imported.evaluation_results)) return imported.evaluation_results;
  if (Array.isArray(imported.candidateResults)) return imported.candidateResults;
  if (imported.scores || imported.total_score != null) return [imported];
  return [];
}

function resolveEvaluationCandidateIndex(result, position) {
  if (Number.isInteger(result.candidateIndex)) return result.candidateIndex;
  if (Number.isInteger(result.candidate_index)) return result.candidate_index;
  if (result.candidateLabel === "A" || result.candidate_label === "A" || result.candidate === "A") return 0;
  if (result.candidateLabel === "B" || result.candidate_label === "B" || result.candidate === "B") return 1;
  return position < 2 ? position : null;
}

function indexFromDataset(value) {
  return Number.parseInt(value, 10);
}

function applyEvaluationResult(index, result) {
  const scores = result.scores || {};

  codexRubric.forEach((axis) => {
    const input = handoffEls[index].querySelector(`[data-rubric-score="${axis.key}"]`);
    const value = scores[axis.key];
    input.value = Number.isFinite(value) ? String(Math.min(axis.max, Math.max(0, value))) : "";
  });

  handoffField(index, "rubricJson").value = JSON.stringify(result, null, 2);

  const summary = [
    result.summary,
    result.verdict ? `verdict: ${result.verdict}` : "",
    arraySummary("missed", result.missed_requirements),
    arraySummary("bugs", result.bugs_or_risks),
    arraySummary("efficiency", result.efficiency_notes)
  ]
    .filter(Boolean)
    .join("\n");

  if (summary && !handoffField(index, "notes").value.trim()) {
    handoffField(index, "notes").value = summary;
  }

  updateRubricTotal(index);
}

function arraySummary(label, value) {
  return Array.isArray(value) && value.length ? `${label}: ${value.join(" / ")}` : "";
}

async function copyTextWithFallback(text) {
  const scratch = document.createElement("textarea");
  scratch.value = text;
  scratch.setAttribute("readonly", "");
  scratch.style.position = "fixed";
  scratch.style.left = "-9999px";
  document.body.append(scratch);
  scratch.select();
  document.execCommand("copy");
  scratch.remove();
}

function saveHandoffEvaluation(options = {}) {
  if (!currentRun) {
    setStatus("先に比較を実行してください", "error");
    return 0;
  }

  const evaluations = [0, 1].map((index) => readHandoffEvaluation(index, options));
  const invalid = evaluations.find((evaluation) => evaluation.error);
  if (invalid) {
    if (!options.silent) {
      setStatus(invalid.error, "error");
      invalid.focusEl.focus();
    }
    return 0;
  }

  const filledCount = evaluations.filter(Boolean).length;
  if (!filledCount) {
    if (!options.silent) {
      setStatus("候補Aまたは候補BのCodex評価を入力してください", "error");
      handoffField(0, "prompt").focus();
    }
    return 0;
  }

  currentRun.codexEvaluations = evaluations;
  upsertHistoryEntry(makeHistoryEntry(currentRun));
  history = history.slice(0, 100);
  saveHistory();
  renderHistory();
  handoffMetaEl.textContent = `記録済み ${filledCount}件`;
  if (!options.silent) {
    setStatus("候補別のCodex引き継ぎ評価を記録しました", "ready");
  }
  return filledCount;
}

function readHandoffEvaluation(index, options = {}) {
  const promptEl = handoffField(index, "prompt");
  const outcomeEl = handoffField(index, "outcome");
  const notesEl = handoffField(index, "notes");
  const prompt = promptEl.value.trim();
  const outcome = outcomeEl.value.trim();
  const notes = notesEl.value.trim();
  const riskFlags = handoffRiskEls(index).filter((input) => input.checked).map((input) => input.dataset.handoffRisk);
  const rubric = readRubricEvaluation(index);

  if (!prompt && !outcome && !notes && riskFlags.length === 0 && !rubric.hasInput) {
    return null;
  }

  if (!prompt) {
    return { error: `候補${labelFor(index)}のCodexに渡した文章を入力してください`, focusEl: promptEl };
  }

  if (options.allowMissingOutcome && !outcome && !rubric.hasInput && !notes && riskFlags.length === 0) {
    return null;
  }

  if (!outcome && !(options.allowMissingOutcome && rubric.hasInput)) {
    return { error: `候補${labelFor(index)}のCodex結果を入力してください`, focusEl: outcomeEl };
  }

  const hasManualScores = Boolean(outcome || notes || riskFlags.length);

  return {
    createdAt: new Date().toISOString(),
    source: currentRun.handoffSources[index] || {
      slot: "manual",
      candidateIndex: index,
      model: currentRun.candidates[index]?.model || ""
    },
    candidateIndex: index,
    handoffPrompt: prompt,
    codexOutcome: outcome,
    scores: hasManualScores
      ? {
          intent: readNumber(handoffField(index, "intent").value, 1, 5, 3),
          progress: readNumber(handoffField(index, "progress").value, 1, 5, 3),
          constraint: readNumber(handoffField(index, "constraint").value, 1, 5, 3),
          correction: readNumber(handoffField(index, "correction").value, 1, 5, 3)
        }
      : {},
    riskFlags,
    notes,
    rubric: {
      version: "codex_handoff_1000_v1",
      total: rubric.total,
      scores: rubric.scores,
      evaluatorOutput: rubric.evaluatorOutput
    }
  };
}

function resetHandoffForm() {
  handoffEls.forEach((panel, index) => {
    handoffField(index, "prompt").value = "";
    handoffField(index, "outcome").value = "";
    handoffField(index, "intent").value = "5";
    handoffField(index, "progress").value = "5";
    handoffField(index, "constraint").value = "5";
    handoffField(index, "correction").value = "5";
    handoffField(index, "notes").value = "";
    handoffField(index, "rubricJson").value = "";
    handoffScoreEls(index).forEach((input) => {
      input.value = "";
    });
    updateRubricTotal(index);
    handoffRiskEls(index).forEach((input) => {
      input.checked = false;
    });
  });
  handoffMetaEl.textContent = "未記録";
}

function makeHistoryEntry(run) {
  return {
    id: run.id,
    createdAt: run.createdAt,
    prompt: run.prompt,
    runMode: normalizeRunMode(run.runMode),
    winner: run.winner,
    displayVote: run.vote,
    candidates: run.candidates.map((candidate) => ({
      provider: candidate.provider,
      baseUrl: candidate.baseUrl,
      model: candidate.model,
      temperature: candidate.temperature,
      maxTokens: candidate.maxTokens
    })),
    results: run.results.map((result) => ({
      status: result.status,
      durationMs: result.durationMs,
      completionTokens: result.completionTokens,
      totalTokens: result.totalTokens,
      content: result.content
    })),
    codexEvaluations: run.codexEvaluations
  };
}

function upsertHistoryEntry(entry) {
  const existingIndex = history.findIndex((item) => item.id === entry.id);
  if (existingIndex === -1) {
    history.unshift(entry);
  } else {
    history[existingIndex] = entry;
  }
}

function handoffField(index, field) {
  return handoffEls[index].querySelector(`[data-handoff-field="${field}"]`);
}

function handoffRiskEls(index) {
  return [...handoffEls[index].querySelectorAll("[data-handoff-risk]")];
}

function handoffScoreEls(index) {
  return [...handoffEls[index].querySelectorAll("[data-rubric-score]")];
}

function readRubricEvaluation(index) {
  const scores = {};
  let total = 0;
  let hasInput = false;

  for (const axis of codexRubric) {
    const input = handoffEls[index].querySelector(`[data-rubric-score="${axis.key}"]`);
    const raw = input.value.trim();
    const score = raw ? readNumber(raw, 0, axis.max, 0) : 0;
    if (raw) hasInput = true;
    scores[axis.key] = score;
    total += score;
  }

  const evaluatorOutput = handoffField(index, "rubricJson").value.trim();
  if (evaluatorOutput) hasInput = true;

  return {
    evaluatorOutput,
    hasInput,
    scores,
    total
  };
}

function updateRubricTotal(index) {
  const total = readRubricEvaluation(index).total;
  const totalEl = handoffEls[index].querySelector("[data-rubric-total]");
  totalEl.textContent = `${total} / 1000`;
  totalEl.classList.toggle("is-high", total >= 800);
  totalEl.classList.toggle("is-low", total > 0 && total < 600);
}

function readCandidate(index) {
  const candidateEl = candidateEls[index];
  const valueFor = (field) => candidateEl.querySelector(`[data-field="${field}"]`).value.trim();

  return {
    provider: valueFor("provider"),
    baseUrl: valueFor("baseUrl"),
    model: valueFor("model"),
    apiKey: valueFor("apiKey"),
    temperature: readNumber(valueFor("temperature"), 0, 2, 0.7),
    maxTokens: readNumber(valueFor("maxTokens"), 1, 32768, 1024)
  };
}

function buildMessages(systemPrompt, userPrompt) {
  return [
    ...(systemPrompt.trim() ? [{ role: "system", content: systemPrompt.trim() }] : []),
    { role: "user", content: userPrompt.trim() }
  ];
}

async function postJson(url, body, signal) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify(body),
    signal
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `${response.status} ${response.statusText}`);
  }
  return data;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY) || "null");
    if (!saved) return structuredClone(defaultState);
    const nextState = {
      ...structuredClone(defaultState),
      ...saved,
      candidates: [0, 1].map((index) => ({
        ...defaultState.candidates[index],
        ...(saved.candidates?.[index] || {}),
        apiKey: ""
      }))
    };
    nextState.runMode = normalizeRunMode(nextState.runMode);
    return nextState;
  } catch {
    return structuredClone(defaultState);
  }
}

function persistState() {
  const safeState = {
    ...state,
    candidates: state.candidates.map((candidate) => ({
      ...candidate,
      apiKey: ""
    }))
  };
  localStorage.setItem(STATE_KEY, JSON.stringify(safeState));
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function setStatus(message, tone) {
  statusEl.textContent = message;
  statusEl.classList.toggle("is-busy", tone === "busy");
  statusEl.classList.toggle("is-error", tone === "error");
}

function readNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function formatMs(value) {
  if (!Number.isFinite(value)) return "--";
  if (value < 1000) return `${Math.round(value)}ms`;
  return `${(value / 1000).toFixed(value < 10000 ? 1 : 0)}s`;
}

function formatTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function labelFor(index) {
  return index === 0 ? "A" : "B";
}

function providerText(provider) {
  return provider === "ollama" ? "Ollama" : "OpenAI互換";
}

function normalizeRunMode(value) {
  return value === "sequential" ? "sequential" : "parallel";
}

function runModeText(value) {
  return normalizeRunMode(value) === "sequential" ? "逐次" : "同時";
}

function winnerText(entry) {
  if (entry.winner == null) return "未評価";
  if (entry.winner === "tie") return "引き分け";
  return `候補${labelFor(entry.winner)}`;
}

function modelText(candidate) {
  return `${candidate.model} (${providerText(candidate.provider)})`;
}

function latencyText(entry) {
  return entry.results.map((result, index) => `${labelFor(index)} ${formatMs(result.durationMs)}`).join(" / ");
}

function codexEvalText(entry) {
  const evaluations = codexEvaluationsForEntry(entry);
  if (!evaluations.length) return "-";

  return evaluations
    .map((evaluation) => {
      const scores = evaluation.scores || {};
      const label = evaluation.candidateIndex == null ? "共通" : labelFor(evaluation.candidateIndex);
      const risks = evaluation.riskFlags?.length ? ` 注意${evaluation.riskFlags.length}` : "";
      const rubricTotal = Number.isFinite(evaluation.rubric?.total) ? ` ${evaluation.rubric.total}/1000` : "";
      return `${label}:${rubricTotal} 意図${scores.intent ?? "-"} 進捗${scores.progress ?? "-"} 制約${scores.constraint ?? "-"}${risks}`;
    })
    .join(" / ");
}

function codexEvaluationsForEntry(entry) {
  if (Array.isArray(entry.codexEvaluations)) {
    return entry.codexEvaluations.filter(Boolean);
  }

  return entry.codexEvaluation ? [entry.codexEvaluation] : [];
}

function averageScore(evaluations, key) {
  const values = evaluations
    .map((evaluation) => evaluation.scores?.[key])
    .filter((value) => Number.isFinite(value));
  if (!values.length) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function averageRubricTotal(evaluations) {
  const values = evaluations
    .map((evaluation) => evaluation.rubric?.total)
    .filter((value) => Number.isFinite(value) && value > 0);
  if (!values.length) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function td(text, className) {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) {
    cell.className = className;
  }
  return cell;
}
