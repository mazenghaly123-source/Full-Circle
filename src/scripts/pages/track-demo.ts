// Mock (8 Dec 2026): Track's demo order. The order sits on the circle at the sample; approving it moves the order to
// production, draws the arcs on, opens that stage's row and shows the deposit card. Nothing is sent anywhere.
import type { Feature } from '../core/lifecycle';
import { ARCS, stageAt, stageShares } from '../../data/site';
import { paintArcs } from '../core/mark-arcs';

export const trackDemoFeature: Feature = {
  mount(signal) {
    const svg = document.getElementById('dMark') as SVGSVGElement | null;
    if (!svg) return;
    const rail = document.getElementById('dRail')!, log = document.getElementById('dLog')!;
    const h = document.getElementById('dH')!, p = document.getElementById('dP')!, btns = document.getElementById('dBtns')!;
    const pay = document.getElementById('dPay')!;
    let stage = 5;
    const draw = () => {
      paintArcs(svg, stageShares(stage), document.getElementById('dDot'));
      const g = stageAt(stage);
      document.getElementById('dNum')!.textContent = ARCS[g.part].n;
      document.getElementById('dSub')!.textContent = g.step;
      rail.querySelectorAll('i').forEach((el, i) => { el.className = i < stage - 1 ? 'on' : i === stage - 1 ? 'cur' : ''; });
      rail.querySelectorAll(':scope > div').forEach((el, i) => el.classList.toggle('here', i === g.part));
      log.querySelectorAll<HTMLElement>('li').forEach((li, i) => {
        li.className = i < stage - 1 ? 'done' : i === stage - 1 ? 'now' : '';
        const st = li.querySelector('.st')!;
        st.textContent = i < stage - 1 ? (i === 4 ? 'Approved' : 'Done') : i === stage - 1 ? 'Now' : '';
        if (i === 4 && stage > 5) li.querySelector('.mono.dim')!.textContent = 'Today';
      });
    };
    draw();
    document.getElementById('dApprove')!.addEventListener('click', () => {
      stage = 6;
      h.textContent = 'Approved. Bulk is cut against it.';
      p.textContent = 'The approved sample is now the reference: every piece is checked against it. Your next photo comes from the line.';
      btns.hidden = true;
      pay.hidden = false;
      draw();
    }, { signal });
    document.getElementById('dChanges')!.addEventListener('click', () => {
      p.textContent = 'Mock: here you write what to change, and the sample goes back to the table. Nothing is sent.';
    }, { signal });
    document.getElementById('dPayBtn')!.addEventListener('click', (e) => {
      (e.currentTarget as HTMLButtonElement).textContent = 'Mock: the payment page opens here';
    }, { signal });
  },
};
