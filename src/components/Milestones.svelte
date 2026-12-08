<script lang="ts">
  // Meilensteine (SPEC Phase 6): je Art der zuletzt erreichte und der nächste, mit Freischaltungen
  import { KIND_NAMES, kindProgress, MILESTONES, remaining, UNLOCKS, type KindProgress } from '../core';
  import { app } from '../app/state.svelte';

  const st = $derived(app.milestones);
  const unlocked = $derived(st.reached.flatMap((r) => (r.milestone.unlock ? [UNLOCKS[r.milestone.unlock]] : [])));
  const rows = $derived(kindProgress(st));
  const day = (t: number): string =>
    new Date(t).toLocaleDateString('de-AT', { day: 'numeric', month: 'short', year: 'numeric' });
  /** Anteil bis zum nächsten Meilenstein, vom letzten erreichten aus gerechnet */
  function share(p: KindProgress): number {
    if (!p.next) return 1;
    const from = p.last?.milestone.threshold ?? 0;
    return Math.min(1, Math.max(0, (p.current - from) / (p.next.threshold - from)));
  }
</script>

{#if st.reached.length}
  <h3 class="deep-h">
    Meilensteine <span class="note">· {st.reached.length} von {MILESTONES.length} erreicht</span>
  </h3>
  <table class="miles-table" id="profMilestones">
    <thead>
      <tr><th>Art</th><th>Erreicht</th><th>Als Nächstes</th></tr>
    </thead>
    <tbody>
      {#each rows as p (p.kind)}
        <tr>
          <td>{KIND_NAMES[p.kind]}</td>
          <td>
            {#if p.last}{p.last.milestone.title}<span class="when">{day(p.last.date)}</span>{:else}–{/if}
          </td>
          <td>
            {#if p.next}
              {p.next.title}
              <span class="when">{remaining(p)}</span>
              {#if p.next.unlock}<span class="when unlock-hint">schaltet {UNLOCKS[p.next.unlock].title} frei</span>{/if}
              <span class="bar" aria-hidden="true"><span style:width="{Math.round(share(p) * 100)}%"></span></span>
            {:else}
              alle erreicht
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  {#each unlocked as u (u.id)}
    <p class="small">Freigeschaltet: <b>{u.title}</b>, {u.where}.</p>
  {/each}
{/if}
