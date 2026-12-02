import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { rulesFor } from '../server/secret-rules';

// Once every title has a champion, the overview becomes the closing credits; every other page keeps its scores.
type Win = {eval(code:string):unknown; close():void; document:Document; location:Location};
const { JSDOM } = createRequire(import.meta.url)('jsdom') as {JSDOM:new (html:string, options:object) => {window:Win}};
const page = readFileSync(new URL('../server/live/cod.html', import.meta.url), 'utf8');
const fixture = (day:string) => JSON.parse(readFileSync(new URL(`./fixtures/cod-results-${day}.json`, import.meta.url), 'utf8')) as {r:object; reveal?:object};
// 1 Dec, after Game Night: every final and Champion of Champions is played.
const DEC1 = fixture('2026-12-01');
// 27 Nov: the leagues are done, the finals are not.
const NOV27 = fixture('2026-11-27');
function load(cod:object, still = false){
  const html = page.replace('<!--COD-BOOT-->', `<script>window.COD_BOOT=${JSON.stringify({cod, rules:rulesFor({duel:true, e2:true}), edit:false})};</script>`);
  const dom = new JSDOM(html, {runScripts:'dangerously', pretendToBeVisual:true, url:'http://localhost/live', beforeParse(w:object){
    Object.assign(w, {fetch:() => new Promise(() => {}), matchMedia:(q:string) => ({matches:still && q.includes('reduced-motion'), addEventListener(){}, addListener(){}}), scrollTo(){}});
  }});
  const w = dom.window, run = <T>(code:string) => w.eval(code) as T;
  const go = (hash:string) => { w.location.hash = hash; run('render()'); return w.document.getElementById('app')!.textContent!.replace(/\s+/g, ' '); };
  const rows = (sel:string) => run<string[][]>(`[...document.querySelectorAll('${sel} .cr-row')].map(r => [r.querySelector('dt').textContent, r.querySelector('dd').textContent.replace(/\\s+/g, ' ').trim()])`);
  return {run, go, rows, doc:w.document, close:() => w.close()};
}

describe('Closing credits', () => {
  it('replace the overview once every title is decided', () => {
    const p = load(DEC1);
    expect(p.run('CLOSED()')).toBe(true);
    const home = p.go('#/');
    expect(home).toContain('Game on for Charity');
    expect(home).toContain('Call of Duty');
    expect(home).toMatch(/\d+ Nov – 1 Dec 2026/);
    expect(home).not.toContain('Finals Day.');
    expect(home).toContain('GG');
    expect(home).toContain('Every score stays up');
    p.close();
  });

  it('star every champion, with the Champion of Champions saved for last', () => {
    const p = load(DEC1); p.go('#/');
    expect(p.rows('.cr-star:not(.cr-top)')).toEqual([
      ['FFA Champion', 'Jawahar Jegathananthan'],
      ['2v2 Champions', 'Harin Goonathilake & Jawahar Jegathananthan'],
      ['Challenger 2v2 Champions', 'Andrew Saliheen & Miran Tennakoon'],
      ['Winner of The Showdown', 'Aqeela Raban'],
    ]);
    expect(p.rows('.cr-top')).toEqual([['Champion of Champions', 'Andrew Saliheen']]);
    p.close();
  });

  it('roll every final and league, with a DNS for a no-show', () => {
    const p = load(DEC1);
    const home = p.go('#/');
    expect(home).toContain('1020 – 670');
    expect(home).toContain('Halves 430–300 and 590–370');
    expect(home).toMatch(/1stJawahar Jegathananthan12 pts/);
    expect(home).toMatch(/DNSJawahar Jegathananthan/); // missed both Champion of Champions games
    for (const h of ['The FFA Grand Final', 'The 2v2 Grand Final', 'The Showdown', 'Champion of Champions', 'The Free-for-All League', 'The 2v2 League', 'The Challenger', 'The Challenger 2v2', 'By the numbers'])
      expect(p.run<string[]>(`[...document.querySelectorAll('.cr-h')].map(h => h.textContent)`)).toContain(h);
    const nums = Object.fromEntries(p.rows('.cr-block:has(.cr-h) .cr-list').filter(([k]) => /Most|Matches|Kills|Players/.test(k)));
    expect(nums['Most kills in one game']).toBe('Jawahar Jegathananthan117 kills');
    expect(nums).toMatchObject({'Players':'25', 'Matches played':'48', 'Kills':'5,755', 'Most kills overall':'Jawahar Jegathananthan680 kills'});
    p.close();
  });

  it('show the post-credits scene while Andrew is still Champion of Champions, then end on a thank-you to every player', () => {
    const p = load(DEC1);
    expect(p.go('#/')).toContain('Post-credits scene');
    const blocks = p.run<string[]>(`[...document.getElementById('crRoll').children].map(b => b.className)`);
    expect(blocks.at(-2)).toContain('cr-post');
    expect(blocks.at(-1)).toContain('cr-thanks');
    const quote = p.doc.querySelector('.cr-thanks')!.textContent!.replace(/\s+/g, ' ');
    expect(quote).toContain('25 players turned up, played their hearts out and made this COD happen');
    expect(quote).toContain('Thank you for playing · The GameON team');
    p.close();
  });

  it('keep rolling through live updates, and pause, skip and replay', () => {
    const p = load(DEC1); p.go('#/');
    p.run('CR.d = -10; render(true)'); // jsdom has no layout, so stay on the title card to keep the roll from ending
    expect(p.run('CR.d')).toBe(-10);
    p.run(`document.querySelector('[data-act="cr-play"].btn').click()`);
    expect(p.run('CR.paused')).toBe(true);
    expect(p.doc.getElementById('crPlay')!.textContent).toBe('Play');
    p.run(`document.querySelector('[data-act="cr-skip"]').click()`);
    expect(p.run('CR.done')).toBe(true);
    expect((p.doc.getElementById('crPlay') as HTMLButtonElement).disabled).toBe(true);
    p.run(`document.querySelector('[data-act="cr-replay"]').click()`);
    expect(p.run('CR.done')).toBe(false);
    expect(p.run('CR.d < 0')).toBe(true); // back on the title card
    p.close();
  });

  it('leave every score page as it was', () => {
    const p = load(DEC1);
    expect(p.go('#/ffa')).not.toContain('Post-credits scene');
    expect(p.go('#/ffa')).toContain('Jawahar Jegathananthan');
    expect(p.go('#/classified')).toContain('Champion of Champions');
    p.close();
  });

  it('show the credits as a still page with reduced motion', () => {
    const p = load(DEC1, true); p.go('#/');
    expect(p.doc.querySelector('.credits')!.className).toContain('static');
    expect(p.doc.getElementById('crPlay')).toBeNull();
    p.close();
  });

  it('wait until every title is decided', () => {
    const p = load({...NOV27, reveal:{duel:true}});
    expect(p.run('CLOSED()')).toBe(false);
    expect(p.go('#/')).toContain('Finals Day.');
    p.close();
  });
});
