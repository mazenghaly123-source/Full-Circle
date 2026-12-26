// Track's demo order (Dec 2026): what a client sees, for a visitor with no order. It sits on the circle at its
// sample; approving it moves it to production, draws the arcs on and marks the stage in the list. Nothing is sent
// anywhere, and a page you come back to starts it over.
import { provide } from '../core/lifecycle';
import { ARCS, stageAt, stageShares } from '../../data/site';
import { paintArcs } from '../core/mark-arcs';
import { dates, t } from '../core/i18n';

/** How many days ago the demo passed each stage behind it, so its dates are always recent ones. */
const DAYS_AGO = [28, 24, 17, 10, 0];
const dayOf = (ago: number) => new Date(Date.now() - ago * 864e5).toLocaleDateString(dates, { day: 'numeric', month: 'short' });

export const trackDemoFeature = provide('track-demo', {
  mount(signal) {
    const svg = document.getElementById('dMark') as SVGSVGElement | null;
    if (!svg) return;
    const rail = document.getElementById('dRail')!, log = document.getElementById('dLog')!;
    const h = document.getElementById('dH')!, p = document.getElementById('dP')!, btns = document.getElementById('dBtns')!;
    let stage = 5;
    const draw = () => {
      paintArcs(svg, stageShares(stage), document.getElementById('dDot'));
      const g = stageAt(stage);
      document.getElementById('dNum')!.textContent = t(ARCS[g.part].n);
      document.getElementById('dSub')!.textContent = t(g.step);
      rail.querySelectorAll('i').forEach((el, i) => { el.className = i < stage - 1 ? 'on' : i === stage - 1 ? 'cur' : ''; });
      rail.querySelectorAll(':scope > div').forEach((el, i) => el.classList.toggle('here', i === g.part));
      log.querySelectorAll<HTMLElement>('li').forEach((li, i) => {
        li.className = i < stage - 1 ? 'done' : i === stage - 1 ? 'now' : '';
        li.querySelector('.st')!.textContent = i < stage - 1 ? t(i === 4 ? 'Approved' : 'Done') : i === stage - 1 ? t('Now') : '';
        li.querySelector('.td-d')!.textContent = i < 5 ? (DAYS_AGO[i] ? dayOf(DAYS_AGO[i]) : t('Today')) : t(i === stage - 1 ? 'Today' : 'Next');
      });
    };
    draw();
    document.getElementById('dApprove')!.addEventListener('click', () => {
      stage = 6;
      h.textContent = t('Approved. Bulk is cut against it.');
      p.textContent = t('The approved sample is now the reference: every piece is checked against it. Your next photo comes from the line.');
      btns.hidden = true;
      draw();
      // the button that was pressed is gone, so the focus goes to what changed
      h.focus({ preventScroll: true });
    }, { signal });
    document.getElementById('dChanges')!.addEventListener('click', () => {
      p.textContent = t('Here you write what to change, and the sample goes back to the table.');
    }, { signal });
  },
});
