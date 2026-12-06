// Home "Nothing ships unseen": the small portal demo (approve the sample, request a photo).
import type { Feature } from '../core/lifecycle';
import { $, byId, nowStamp, vib } from '../core/util';
import { STAGES, stageLabel } from '../../data/site';

const demo = { approved: false, photoPending: false, log: [] as { stamp: string; txt: string; tail: string }[] };

function render(doc: Document) {
  const rail = doc.getElementById('pRail'); if (!rail) return;
  const g = byId(doc);
  const approved = demo.approved, t = approved ? 5 : 4;
  g('pStage').textContent = stageLabel(t + 1); g('pNext').textContent = approved ? 'QC result' : 'Approve sample 03';
  g('pChip').classList.toggle('ok', approved); g('pChipT').textContent = approved ? 'Approved' : 'Awaiting approval';
  g('pStamp').classList.toggle('show', approved); g('pApprove').textContent = approved ? 'Reset demo' : 'Approve sample';
  // the stages on the three parts: the ones behind done, the red dot on the one it is at, the parts ahead faded
  [...rail.querySelectorAll('i')].forEach((i, k) => { i.className = k <= t ? 'done' : ''; i.innerHTML = k === t ? '<b></b>' : ''; });
  // (the bars of a part ahead fade, never its name, which stays readable on the light card)
  [...rail.children].forEach((d, p) => { (d.firstElementChild as HTMLElement).style.opacity = p > STAGES[t].part ? '0.45' : '1'; d.classList.toggle('here', p === STAGES[t].part); });
}

/** The whole log, for a page coming back (entries replay their entrance, as the prototype's did). */
function renderLog(doc: Document) {
  const L = doc.getElementById('pLog'); if (!L) return;
  L.hidden = !demo.log.length;
  L.innerHTML = demo.log.map((e) => `<div><span>${e.stamp} / ${e.txt}</span><span>${e.tail}</span></div>`).join('');
  (doc.getElementById('pPhoto') as HTMLButtonElement).disabled = demo.photoPending;
}

function plog(txt: string, tail: string) {
  const e = { stamp: nowStamp(), txt, tail }; demo.log.unshift(e);
  const L = document.getElementById('pLog'); if (!L) return;
  L.hidden = false; const d = document.createElement('div'); d.innerHTML = `<span>${e.stamp} / ${txt}</span><span>${tail}</span>`; L.prepend(d);
}

export const portalDemoFeature: Feature = {
  prepare(doc) { render(doc); renderLog(doc); },
  mount(signal) {
    if (!document.getElementById('pRail')) return;
    $('pApprove').addEventListener('click', () => {
      vib();
      if (demo.approved) { demo.approved = false; demo.log = []; $('pLog').innerHTML = ''; $('pLog').hidden = true; }
      else { demo.approved = true; plog('Sample 03 approved', 'Bulk released'); }
      render(document);
    }, { signal });
    $('pPhoto').addEventListener('click', () => {
      vib(); demo.photoPending = true; $<HTMLButtonElement>('pPhoto').disabled = true; plog('Photo requested', 'Pending');
      // not tied to the page: the photo arrives even if you leave Home, as in the one-document
      // prototype, and the page is updated only if it is on screen
      setTimeout(() => {
        demo.photoPending = false; plog('Photo received / ' + stageLabel(demo.approved ? 6 : 5), 'New');
        const b = document.getElementById('pPhoto') as HTMLButtonElement | null; if (b) b.disabled = false;
      }, 2000);
    }, { signal });
    render(document);
  },
};
