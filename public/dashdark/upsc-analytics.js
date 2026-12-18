/* Lightweight, dependency-free SVG charts for the UPSC analytics workspace.
   Loaded only when the Insights tab is opened; renders only supplied student data. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = { primary: '#cb3cff', secondary: '#00c2ff', success: '#14ca74', warning: '#fdb52a', muted: '#9aa8c7', grid: 'rgba(154,168,199,.18)' };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const svg = (el, markup, label) => { if (!el) return; el.innerHTML = `<svg viewBox="0 0 720 250" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label)}" xmlns="${NS}">${markup}</svg>`; };
  const lineChart = (el, rows, color, threshold = null, label = 'Score trend') => {
    if (!rows.length) { if (el) el.innerHTML = '<p class="muted">No valid mock scores recorded yet. Add a mock result to see your trend.</p>'; return; }
    const left=48,right=690,top=20,bottom=194,w=right-left,h=bottom-top;
    const max=200, y=v=>bottom-(Math.max(0,Math.min(max,v))/max)*h;
    let out='';
    [0,50,100,150,200].forEach(v=>{const yy=y(v);out+=`<line x1="${left}" y1="${yy}" x2="${right}" y2="${yy}" stroke="${COLORS.grid}"/><text x="${left-10}" y="${yy+4}" text-anchor="end" class="chart-axis">${v}</text>`;});
    if (threshold!==null) {const yy=y(threshold);out+=`<line x1="${left}" y1="${yy}" x2="${right}" y2="${yy}" stroke="${COLORS.warning}" stroke-dasharray="6 5"/><text x="${right-2}" y="${yy-7}" text-anchor="end" class="chart-threshold">Qualifying ${threshold}</text>`;}
    const step=rows.length>1?w/(rows.length-1):0;
    const pts=rows.map((r,i)=>({x:rows.length===1?left+w/2:left+i*step,y:y(r.score),r}));
    if(pts.length>1)out+=`<polyline points="${pts.map(p=>`${p.x},${p.y}`).join(' ')}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    pts.forEach((p,i)=>{const rawLabel=p.r.date||p.r.name||'Mock';const labelText=rawLabel.length>8?rawLabel.slice(5,10):rawLabel;out+=`<circle cx="${p.x}" cy="${p.y}" r="5.5" fill="${color}" stroke="#0b1739" stroke-width="2"><title>${esc(p.r.date)} · ${esc(p.r.name)}: ${p.r.score.toFixed(2)}/200</title></circle>`;if(rows.length<=8||i===0||i===rows.length-1)out+=`<text x="${p.x}" y="${bottom+23}" text-anchor="middle" class="chart-axis">${esc(labelText)}</text>`;});
    svg(el,out,label);
  };
  const subjectChart = (el, rows) => {
    const data=rows.filter(r=>r.attempted>0).sort((a,b)=>a.accuracy-b.accuracy).slice(0,8);
    if(!data.length){if(el)el.innerHTML='<p class="muted">No subject-wise question attempts are recorded yet.</p>';return;}
    const rowH=30, height=Math.max(250,data.length*rowH+35), left=190,right=675,barW=right-left;
    let out='';
    data.forEach((r,i)=>{const y=18+i*rowH,w=Math.max(0,Math.min(100,r.accuracy))/100*barW;const c=r.accuracy>=70?COLORS.success:r.accuracy>=50?COLORS.warning:COLORS.primary;out+=`<text x="${left-12}" y="${y+16}" text-anchor="end" class="chart-label">${esc(r.name.length>23?r.name.slice(0,21)+'…':r.name)}</text><rect x="${left}" y="${y+3}" width="${barW}" height="13" rx="6.5" fill="rgba(154,168,199,.12)"/><rect x="${left}" y="${y+3}" width="${w}" height="13" rx="6.5" fill="${c}"><title>${esc(r.name)}: ${r.accuracy.toFixed(1)}% · ${r.correct} correct of ${r.correct+r.wrong} answered</title></rect><text x="${Math.min(right+4,left+w+8)}" y="${y+15}" class="chart-value">${r.accuracy.toFixed(1)}%</text>`;});
    el.innerHTML=`<svg viewBox="0 0 720 ${height}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Accuracy by subject" xmlns="${NS}">${out}</svg>`;
  };
  let lastData=null;
  function render(data){
    if(!data)return;lastData=data;
    const range=document.getElementById('gsTrendRange');const count=range?.value==='all'?data.gsMocks.length:Number(range?.value||10);
    const gs=data.gsMocks.slice(-count);
    lineChart(document.getElementById('dashdarkGsTrend'),gs,COLORS.primary,null,'General Studies mock score trend');
    lineChart(document.getElementById('dashdarkCsatTrend'),data.csatMocks,COLORS.secondary,66.67,'CSAT mock score trend with qualification threshold');
    subjectChart(document.getElementById('dashdarkSubjectChart'),data.subjects);
    const avg=gs.length?gs.reduce((n,r)=>n+r.score,0)/gs.length:null;
    const meta=document.getElementById('dashdarkGsTrendMeta');if(meta)meta.textContent=gs.length?`${gs.length} mock${gs.length===1?'':'s'} shown · Average ${avg.toFixed(1)}/200 · Latest ${gs[gs.length-1].score.toFixed(1)}/200`:'No GS mock scores available.';
    const qualified=data.csatMocks.filter(r=>r.qualifying).length,cm=document.getElementById('dashdarkCsatTrendMeta');if(cm)cm.textContent=data.csatMocks.length?`${qualified} of ${data.csatMocks.length} recorded CSAT mocks above the qualifying threshold · Threshold 66.67/200`:'No CSAT mock scores available.';
  }
  document.addEventListener('change',event=>{if(event.target?.id==='gsTrendRange'&&lastData)render(lastData);});
  window.renderDashdarkAnalytics=render;
  if(window.__pendingDashdarkAnalytics)render(window.__pendingDashdarkAnalytics);
})();
