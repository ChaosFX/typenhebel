<script lang="ts">
  import { BEST_NAMES, formatBest, minutes, UNLOCKS, type BestMetric, type UnlockId } from '../core';
  import { app, TRAINING_ID } from '../app/state.svelte';
  import { fmtTime } from '../ui/format';
  import Insights from './Insights.svelte';
  import Spark from './Spark.svelte';

  let next = $state<HTMLButtonElement>();
  const r = $derived(app.result);
  const inBook = $derived(app.book.id === TRAINING_ID ? 'im Training' : 'in diesem Buch');
  const badges = $derived.by(() => {
    if (!r) return [];
    const out = r.perfect ? ['Fehlerfrei'] : [];
    if (r.bests.some((b) => b.scope === 'all')) out.push('Neuer Bestwert');
    else if (r.bests.length) out.push(`Bestwert ${inBook}`);
    if (r.milestones.length) out.push('Meilenstein');
    if (r.goal) out.push('Tagesziel erreicht');
    return out;
  });
  /** Kennzahlen mit neuem Bestwert: Die Kachel wird hervorgehoben */
  const best = $derived(new Set<BestMetric>(r?.bests.map((b) => b.metric)));
  const bestText = $derived(
    r?.bests
      .map(
        (b) =>
          `${b.metric === 'wpm' ? '' : BEST_NAMES[b.metric] + ' '}${formatBest(b.metric, b.value)}` +
          `${b.scope === 'book' ? ' ' + inBook : ''} (vorher ${formatBest(b.metric, b.prev)})`,
      )
      .join(' · ') ?? '',
  );

  /** „Heute 16 von 15 Minuten · 5 Tage in Folge“ */
  const dayLine = $derived.by(() => {
    if (!r) return '';
    const goal = app.settings.dailyGoal;
    const parts = [
      goal > 0 ? `Heute ${minutes(app.todayMs)} von ${goal} Minuten` : `Heute ${minutes(app.todayMs)} Minuten geübt`,
    ];
    if (app.streak.current > 1) parts.push(`${app.streak.current} Tage in Folge`);
    return parts.join(' · ');
  });

  const unlocks = $derived(r?.milestones.flatMap((x) => (x.unlock ? [UNLOCKS[x.unlock]] : [])) ?? []);
  /** Freischaltung eingeschaltet (nur für diese Karte) */
  let used = $state<UnlockId[]>([]);
  function use(id: UnlockId): void {
    app.useUnlock(id);
    used = [...used, id];
    next?.focus();
  }

  $effect(() => {
    if (r) {
      used = [];
      next?.focus();
    }
  });

  /** Nach dem Sichern verschwindet die Erinnerung von selbst (exportDue wird falsch). */
  function exportNow(): void {
    void app.exportData(true);
    next?.focus();
  }

  function again(): void {
    app.restart();
  }
</script>

<div class="veil" id="resultVeil" hidden={!r}>
  <div class="card" id="resultCard" role="dialog" aria-modal="true" aria-labelledby="resTitle">
    {#if r}
      {@const st = r.stats}
      <h2 id="resTitle">Abschnitt geschafft</h2>
      <div class="sub">{r.sub}</div>
      {#if badges.length}
        <div class="badges">
          {#each badges as b (b)}<span class="badge">{b}</span>{/each}
        </div>
      {/if}
      <div class="big">
        <div class:best={best.has('wpm')}><b>{Math.round(st.wpm)}</b><span>WPM netto</span></div>
        <div class:best={best.has('accuracy')}>
          <b>{(st.accuracy * 100).toFixed(1).replace('.', ',')} %</b><span>Genauigkeit</span>
        </div>
        <div class:best={best.has('consistency')}>
          <b>{st.consistency === null ? '–' : Math.round(st.consistency) + ' %'}</b><span>Gleichmäßigkeit</span>
        </div>
        <div><b>{fmtTime(st.durationMs)}</b><span>Zeit</span></div>
      </div>
      {#if bestText}<p class="bests" id="resBests">
          {r.bests.length === 1 ? 'Bestwert' : 'Bestwerte'}: {bestText}
        </p>{/if}
      {#if r.milestones.length}
        <p class="milestone" id="resMilestones">
          {r.milestones.length === 1 ? 'Meilenstein' : 'Meilensteine'}: {r.milestones.map((x) => x.title).join(' · ')}
        </p>
      {/if}
      {#each unlocks as u (u.id)}
        <p class="unlock" id={'resUnlock-' + u.id}>
          Freigeschaltet: <b>{u.title}</b>, ab jetzt {u.where}.
          {#if used.includes(u.id)}
            Eingeschaltet.
          {:else}
            <button class="link" onclick={() => use(u.id)}>Gleich einschalten</button>
          {/if}
        </p>
      {/each}
      <p class="dayline" id="resDay">{dayLine}</p>
      <div class="small">
        {`Brutto ${Math.round(st.raw)} WPM · ${st.errors} Fehler · ${st.backspaces} Korrekturen · ` +
          `längste fehlerfreie Serie ${st.bestStreak} · ${Math.round(st.wpm * 5)} Zeichen/min`}
      </div>
      <Spark vals={r.series} />
      <h3>
        {`Auffälligkeiten aus deinem Profil (${r.profileSessions} ${r.profileSessions === 1 ? 'Abschnitt' : 'Abschnitte'})`}
      </h3>
      <Insights a={r.analysis} />
      {#if app.exportDue}
        <p class="remind" id="resRemind">
          {`Seit deiner letzten Sicherung hast du ${app.sessions.length - app.exportedAtSessions} Abschnitte geübt. ` +
            'Browserdaten können verloren gehen – '}<button class="link" id="resExport" onclick={exportNow}
            >jetzt sichern</button
          >.
        </p>
      {/if}
      <div class="actions">
        <button id="resAgain" onclick={again}>Nochmal</button><button
          class="primary"
          id="resNext"
          bind:this={next}
          onclick={() => app.go(1)}>Weiter ↵</button
        >
      </div>
    {/if}
  </div>
</div>
