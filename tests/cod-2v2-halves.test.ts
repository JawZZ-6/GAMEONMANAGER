import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { rulesFor } from '../server/secret-rules';
import { codChangesSchema } from '../shared/cod';

// The 2v2 Grand Final is one match of two 15-minute halves, switching sides at half-time: organisers enter
// each half, the totals decide it, and a level final is settled by a sudden-death decider.
type Win = {eval(code:string):unknown; close():void; document:Document; location:Location};
const { JSDOM } = createRequire(import.meta.url)('jsdom') as {JSDOM:new (html:string, options:object) => {window:Win}};
const page = readFileSync(new URL('../server/live/cod.html', import.meta.url), 'utf8');
// 26 Nov: the 2v2 league is complete. Harin & Jawahar (#1) meet Tharindu & Viraj (#2) in the final.
const DONE = JSON.parse(readFileSync(new URL('./fixtures/cod-results-2026-11-26.json', import.meta.url), 'utf8')) as {r:Record<string, unknown>};
const at = (final?:object) => ({...DONE, r:{...DONE.r, ...(final ? {'F-2V2':final} : {})}});
function load(cod:object, edit = false){
  const html = page.replace('<!--COD-BOOT-->', `<script>window.COD_BOOT=${JSON.stringify({cod, rules:rulesFor(), edit})};</script>`);
  const dom = new JSDOM(html, {runScripts:'dangerously', pretendToBeVisual:true, url:'http://localhost/live', beforeParse(w:object){
    Object.assign(w, {fetch:() => new Promise(() => {}), matchMedia:() => ({matches:false, addEventListener(){}, addListener(){}}), scrollTo(){}});
  }});
  const w = dom.window, run = <T>(code:string) => w.eval(code) as T;
  const show = () => { w.location.hash = '#/2v2'; run('render()'); return (w.document.querySelector('.gfb')?.textContent || '').replace(/\s+/g, ' '); };
  // Types a half's score for a team (0 = Harin & Jawahar, 1 = Tharindu & Viraj) the way an organiser would.
  const type = (half:number, team:number, v:string) => run(`(() => { const i = document.getElementById('h-F-2V2-${half}-${team}'); i.value = '${v}'; i.dispatchEvent(new Event('input', {bubbles:true})); i.dispatchEvent(new Event('change', {bubbles:true})); })()`);
  return {w, run, show, type, close:() => w.close()};
}

describe('2v2 Grand Final halves on the server', () => {
  it('takes each half, the totals and the decider, and nothing else', () => {
    const ok = (value:object) => codChangesSchema.safeParse({changes:[{op:'result', id:'F-2V2', value}]}).success;
    expect(ok({s:[700, 650], h:[[400, 300], [300, 350]]})).toBe(true);
    expect(ok({s:[null, null], h:[[400, 300], [null, null]]})).toBe(true);
    expect(ok({s:[650, 650], h:[[400, 250], [250, 400]], d:1})).toBe(true);
    expect(ok({s:[1200, 1100]})).toBe(true);
    expect(ok({s:[650, 650], d:2})).toBe(false);
    expect(ok({s:[650, 650], h:[[400, 250]]})).toBe(false);
  });
});

describe('2v2 Grand Final halves on /live', () => {
  it('lets organisers enter each half, shows half-time, then adds up the totals', () => {
    const p = load(at(), true);
    p.show();
    p.type(0, 0, '400'); p.type(0, 1, '300');
    expect(p.run('S.r["F-2V2"]')).toEqual({h:[[400, 300], [null, null]], s:[null, null]});
    let txt = p.show();
    expect(txt).toContain('Half-time: Harin & Jawahar 400–300 Tharindu & Viraj');
    expect(p.run('status("F-2V2").t')).toBe('Half-time');
    expect(p.run('champion("t2")')).toBeNull();
    p.type(1, 0, '300'); p.type(1, 1, '350');
    expect(p.run('S.r["F-2V2"]')).toEqual({h:[[400, 300], [300, 350]], s:[700, 650]});
    expect(p.run('tShort(champion("t2"))')).toBe('Harin & Jawahar');
    txt = p.show();
    expect(txt).toContain('2v2 champions');expect(txt).not.toContain('Half-time:');
    expect(p.run('pending()')).toEqual([{op:'result', id:'F-2V2', value:{h:[[400, 300], [300, 350]], s:[700, 650]}}]);
    p.close();
  });

  it('shows viewers each team’s total with the halves that make it up', () => {
    const p = load(at({h:[[400, 300], [300, 350]], s:[700, 650]}));
    const txt = p.show();
    expect(txt).toMatch(/700.*400 \+ 300.*650.*300 \+ 350/);
    expect(txt).toContain('Two 15-minute halves · sides switch at half-time');
    expect(p.run<number>(`document.querySelectorAll('input[data-h]').length`)).toBe(0);
    p.close();
  });

  it('asks for the sudden-death decider when the totals are level, and crowns its winner', () => {
    const p = load(at({h:[[400, 250], [250, 400]], s:[650, 650]}), true);
    let txt = p.show();
    expect(p.run('champion("t2")')).toBeNull();
    expect(p.run('status("F-2V2").t')).toBe('Decider');
    expect(txt).toContain('Level at 650–650. Decider won by');
    p.run(`document.querySelector('[data-act="dec"][data-w="1"]').click()`);
    expect(p.run('S.r["F-2V2"].d')).toBe(1);
    expect(p.run('tShort(champion("t2"))')).toBe('Tharindu & Viraj');
    txt = p.show();
    expect(txt).toContain('won on the sudden-death decider');
    expect(p.run('resText("F-2V2")')).toBe('Tharindu & Viraj win 650–650 on the decider');
    // Correcting a half so the totals differ drops the decider, and the scores decide it again.
    p.type(1, 0, '450');
    expect(p.run('S.r["F-2V2"]')).toEqual({h:[[400, 250], [450, 400]], s:[850, 650]});
    expect(p.run('tShort(champion("t2"))')).toBe('Harin & Jawahar');
    p.close();
  });

  it('tells viewers a level final goes to a sudden-death decider', () => {
    const p = load(at({h:[[400, 250], [250, 400]], s:[650, 650]}));
    expect(p.show()).toContain('Level at 650–650. Sudden-death decider: the first team to get a kill wins.');
    expect(p.run<number>(`document.querySelectorAll('[data-act="dec"]').length`)).toBe(0);
    p.close();
  });
});

describe('2v2 Grand Final rules', () => {
  it('describe the two halves, the side switch and the decider', () => {
    const t = JSON.stringify(rulesFor().tiles.find(x => x.id === 'cod-finals'));
    expect(t).toContain('two 15-minute halves');
    expect(t).toContain('Teams switch sides at half-time');
    expect(t).toContain('higher total wins the title');
    expect(t).toContain('first team to get a kill wins');
  });
});
