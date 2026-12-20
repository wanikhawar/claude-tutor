<script lang="ts">
  import type { Snippet } from "svelte";
  import { isMcq } from "../../core/types";
  import type { Question } from "../lib/api";
  import Markdown from "./Markdown.svelte";
  import Icon from "./Icon.svelte";

  let {
    q,
    n,
    total,
    choice = null,
    answered = null,
    interactive,
    onchoose,
    controls,
  }: {
    q: Question;
    n: number;
    total: number;
    choice?: number | null;
    answered?: number | null;
    interactive: boolean;
    onchoose: (i: number) => void;
    controls: Snippet;
  } = $props();

  const KIND = {
    mcq: "Multiple choice",
    short: "Short answer",
    explain_why: "Explain why",
    spot_error: "Spot the error",
  };
  const mcq = $derived(isMcq(q));
  const revealed = $derived(answered !== null);

  /** Arrow keys move the selection, like native radio buttons. */
  function onKey(e: KeyboardEvent) {
    if (!interactive) return;
    const dir =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    e.stopPropagation();
    const n = q.options.length;
    const next = choice === null ? (dir > 0 ? 0 : n - 1) : (choice + dir + n) % n;
    onchoose(next);
    const group = e.currentTarget as HTMLElement;
    queueMicrotask(() => group.querySelectorAll<HTMLElement>("button")[next]?.focus());
  }
</script>

<div class="q">
  <div>
    <p class="meta">
      <span class="progress">Question {n} of {total}</span>
      <span>{KIND[q.kind] ?? "Question"}</span>
    </p>
    {#if total > 1}
      <div class="track" aria-hidden="true"><span style:width={`${(n / total) * 100}%`}></span></div>
    {/if}
    {#if q.concept}
      <p class="concept"><Markdown md={q.concept} inline /></p>
    {/if}
  </div>
  <div class="question-prompt"><Markdown md={q.question} /></div>
  {#if mcq}
    <div class="opts" role="radiogroup" aria-label="Answer options" tabindex="-1" onkeydown={onKey}>
      {#each q.options as o, i}
        {@const correct = revealed && i === q.correct_option}
        {@const wrong = revealed && answered === i && i !== q.correct_option}
        <button
          type="button"
          role="radio"
          aria-checked={revealed ? answered === i : choice === i}
          aria-keyshortcuts={interactive && i < 9 ? String(i + 1) : undefined}
          tabindex={interactive && (choice === i || (choice === null && i === 0)) ? 0 : -1}
          class:sel={!revealed && choice === i}
          class:correct
          class:wrong
          disabled={!interactive}
          onclick={() => onchoose(i)}
        >
          <span class="key">{i + 1}</span>
          <span class="opt-text"><Markdown md={o} inline /></span>
          {#if correct}
            <span class="result"><Icon name="check" size={16} stroke={3} /></span>
            <span class="ct-sr-only">(correct answer)</span>
          {:else if wrong}
            <span class="result"><Icon name="x" size={16} stroke={3} /></span>
            <span class="ct-sr-only">(your answer, incorrect)</span>
          {/if}
        </button>
      {/each}
    </div>
    {#if interactive}{@render controls()}{/if}
  {/if}
</div>

<style>
  .q {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  .meta {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 2px 12px;
    padding-bottom: 6px;

    color: var(--text-2);
    font-size: 11px;
    line-height: 1.4;
  }
  .track {
    height: 3px;
    border-radius: 2px;
    background: var(--surface-3);
    overflow: hidden;
  }
  .track span {
    display: block;
    height: 100%;
    background: var(--accent);
  }
  .progress {
    color: var(--accent);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .concept {
    padding-top: 6px;
    color: var(--text-2);
    font-size: 12px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  .question-prompt {
    font-size: 15px;
    font-weight: 550;
    overflow-wrap: anywhere;
  }
  .question-prompt > :global(.ct-md) {
    line-height: 1.45;
  }
  .opts {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 5px;
  }
  .opts button {
    display: flex;
    gap: 8px;
    align-items: center;
    text-align: left;
    min-height: 38px;
    padding: 5px 8px;
    border-radius: var(--r-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    font-size: 13px;
    line-height: 1.4;
    transition:
      border-color 0.12s,
      background 0.12s;
  }
  .opts button:hover:not(:disabled, .sel) {
    border-color: var(--border-strong);
    background: var(--surface-2);
  }
  .opts button.sel {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .opts button.correct {
    border-color: var(--good);
    background: var(--good-soft);
  }
  .opts button.wrong {
    border-color: var(--bad);
    background: var(--bad-soft);
  }
  .opt-text {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    overflow-x: auto;
    overflow-y: hidden;
    padding-block: 2px;
  }
  .result {
    display: flex;
    flex: none;
  }
  .correct .result {
    color: var(--good);
  }
  .wrong .result {
    color: var(--bad);
  }
  .key {
    width: 20px;
    height: 20px;
    flex: none;
    border-radius: 5px;
    display: grid;
    place-items: center;
    font-size: 11px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    background: var(--surface-2);
    color: var(--text-2);
  }
  .sel .key {
    background: var(--accent);
    color: var(--accent-text);
  }
  .correct .key {
    background: var(--good);
    color: var(--surface);
  }
  .wrong .key {
    background: var(--bad);
    color: var(--surface);
  }
</style>
