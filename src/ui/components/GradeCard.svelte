<script lang="ts">
  import type { Grade, Question } from "../lib/api";
  import Markdown from "./Markdown.svelte";
  import Icon from "./Icon.svelte";

  let {
    g,
    q,
    latest,
    checkId,
    onexplain,
  }: { g: Grade; q: Question; latest: boolean; checkId: string; onexplain?: () => void } = $props();

  const state = $derived(g.correct ? "good" : g.score >= 40 ? "part" : "bad");
  const title = $derived(g.correct ? "Correct" : g.score >= 40 ? "Partly right" : "Not quite");
  const diagnosis = $derived(g.misconception.trim());
  const feedback = $derived(g.feedback.trim());
  const correction = $derived(
    [q.explanation, g.feedback].find((text) => {
      const trimmed = text.trim();
      return trimmed && trimmed !== diagnosis;
    }),
  );
</script>

<div class="grade">
  <div class="verdict {state}">
    <span class="badge">
      <Icon name={g.correct ? "check" : state === "part" ? "help" : "x"} size={14} stroke={2.5} />
    </span>
    <h3>{title}</h3>
  </div>
  {#if g.correct}
    {#if feedback}<Markdown md={g.feedback} />{/if}
  {:else}
    {#if diagnosis}
      <div class="diagnosis"><Markdown md={g.misconception} /></div>
    {/if}
    {#if correction}
      <div class="correction">
        <h4>What to keep</h4>
        <Markdown md={correction} />
      </div>
    {/if}
    {#if g.check_question}
      <div class="check">
        <h4>Quick check</h4>
        <div id={checkId}><Markdown md={g.check_question} /></div>
      </div>
    {/if}
    <div class="details">
      {#if feedback && feedback !== correction?.trim() && feedback !== diagnosis}
        <details class="fold"><summary>Feedback details</summary><Markdown md={g.feedback} /></details>
      {/if}
      {#if g.lesson}
        <details class="fold"><summary>Mini-lesson</summary><Markdown md={g.lesson} /></details>
      {/if}
      {#if g.analogy}
        <details class="fold"><summary>Analogy</summary><Markdown md={g.analogy} /></details>
      {/if}
      {#if g.prerequisite_gap}
        <details class="fold"><summary>Prerequisite</summary><Markdown md={g.prerequisite_gap} /></details>
      {/if}
      <details class="fold">
        <summary>Answer key</summary>
        <div class="muted"><Markdown md={q.answer} /></div>
      </details>
    </div>
    {#if onexplain && latest}
      <button class="btn sm ghost self-start" onclick={onexplain}>
        <Icon name="brain" size={15} />Explain this concept next
      </button>
    {/if}
  {/if}
</div>

<style>
  .grade {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    font-size: 13px;
    overflow-wrap: anywhere;
  }
  .grade :global(.ct-md) {
    line-height: 1.45;
  }
  .verdict {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 14px;
  }
  .badge {
    width: 22px;
    height: 22px;
    border-radius: 6px;
    display: grid;
    place-items: center;
    flex: none;
  }
  .good .badge {
    color: var(--good);
    background: var(--good-soft);
  }
  .part .badge {
    color: var(--warn);
    background: var(--warn-soft);
  }
  .bad .badge {
    color: var(--bad);
    background: var(--bad-soft);
  }
  .diagnosis {
    font-weight: 550;
  }
  .check {
    border-inline-start: 2px solid var(--accent);
    border-radius: var(--r-sm);
    background: var(--accent-soft);
    padding: 8px 10px;
    font-size: 14px;
    font-weight: 550;
  }
  .correction h4,
  .check h4 {
    margin-bottom: 3px;
    font-size: 12px;
    letter-spacing: 0;
  }
  .correction h4 {
    color: var(--text-2);
  }
  .details .fold {
    border: 0;
    border-bottom: 1px solid var(--border);
    border-radius: 0;
    padding-inline: 0;
  }
  .details .fold > summary {
    min-height: 29px;
    padding-block: 5px;
    color: var(--text-2);
    font-size: 12px;
  }
  .self-start {
    align-self: flex-start;
  }
</style>
