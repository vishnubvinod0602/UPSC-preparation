/* Study-plan PDF export: print-ready document generated from the active shared plan. In the print dialog choose Save as PDF. */
(function () {
  'use strict';
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);
    });
  }
  function fmt(v) {
    if (!v) return '—';
    var d = new Date(String(v) + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? String(v) :
      d.toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'});
  }
  window.exportStudyPlanPdf = function () {
    var master = window.sharedMasterPlan || {};
    var plan = Array.isArray(master.plan108) ? master.plan108 : [];
    if (!plan.length) {
      var msg = 'The shared study plan has not loaded. Reload the plan and try again.';
      if (typeof window.siteMessagePopup === 'function') window.siteMessagePopup(msg, 'PDF export unavailable');
      else window.alert(msg);
      return;
    }
    var meta = master.studyPlanMetadata || {}, period = meta.period || {};
    var title = meta.title || 'UPSC Prelims Study Plan';
    var start = period.start || plan[0].date || '';
    var end = period.end || plan[plan.length - 1].date || '';
    var days = plan.map(function (d) {
      var tasks = (Array.isArray(d.tasks) ? d.tasks : []).map(function (x) { return String(x || '').trim(); }).filter(Boolean);
      return '<article class="day"><div class="dayhead"><b>Day ' + esc(d.day) + ' · ' + esc(fmt(d.date)) +
        '</b><b>' + esc(d.subject || '') + '</b></div><h3>' + esc(d.focus || d.main_topic || 'Study session') + '</h3>' +
        (d.phase ? '<p class="muted">' + esc(d.phase) + '</p>' : '') +
        (d.checkpoint ? '<p class="checkpoint"><b>Checkpoint:</b> ' + esc(d.checkpoint) + '</p>' : '') +
        (tasks.length ? '<ul>' + tasks.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
        '</article>';
    }).join('');
    var hours = Array.isArray(meta.daily_hour_framework) ? meta.daily_hour_framework : [];
    var conflicts = Array.isArray(meta.source_conflicts_resolved) ? meta.source_conflicts_resolved : [];
    var html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
      '@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:10pt/1.45 Arial,sans-serif;color:#172b35}' +
      'h1{font-size:22pt;color:#153d45;margin:0 0 6px}h2{font-size:14pt;color:#153d45;margin:20px 0 8px}h3{font-size:11pt;margin:5px 0}' +
      '.cover{border-bottom:3px solid #c49a52;padding-bottom:12px;margin-bottom:16px}.muted{color:#63747b;font-size:9pt;margin:3px 0}' +
      '.summary{display:flex;gap:18px;flex-wrap:wrap;margin-top:10px}.day{border:1px solid #d5dfe1;border-radius:5px;padding:9px 11px;margin:0 0 9px;break-inside:avoid;page-break-inside:avoid}' +
      '.dayhead{display:flex;justify-content:space-between;gap:12px;color:#1d5960;font-size:9pt}.checkpoint{background:#f4f7f6;padding:5px 7px;border-left:3px solid #c49a52}' +
      'ul{margin:5px 0;padding-left:19px}li{margin:2px 0}.footer{border-top:1px solid #ddd;margin-top:18px;padding-top:7px;color:#66777e;font-size:8pt}' +
      '@media screen{body{max-width:850px;margin:24px auto;padding:0 20px}.day{box-shadow:0 1px 3px #0001}}</style></head><body>' +
      '<header class="cover"><h1>' + esc(title) + '</h1><div>UPSC study timetable · ' + esc(fmt(start)) + ' – ' + esc(fmt(end)) +
      '</div><div class="summary"><b>Total days: ' + plan.length + '</b>' +
      (period.expected_prelims_date ? '<b>Expected Prelims: ' + esc(fmt(period.expected_prelims_date)) + '</b>' : '') +
      (period.rbi_grade_exam_date ? '<b>RBI Grade B: ' + esc(fmt(period.rbi_grade_exam_date)) + '</b>' : '') +
      '</div></header>' +
      (hours.length ? '<h2>Daily hour framework</h2><ul>' + hours.map(function (x) { return '<li>' + esc(typeof x === 'string' ? x : JSON.stringify(x)) + '</li>'; }).join('') + '</ul>' : '') +
      '<h2>Daily schedule</h2>' + days +
      (conflicts.length ? '<h2>Source conflicts resolved</h2><ul>' + conflicts.map(function (x) { return '<li>' + esc(typeof x === 'string' ? x : JSON.stringify(x)) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="footer">Generated from the active shared study plan in UPSC Prelims Preparation Studio. Private student completion records are not included.</div>' +
      '<script>window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},400);});</script></body></html>';
    var win = window.open('', '_blank');
    if (!win) {
      var blocked = 'Allow pop-ups for this site to generate the plan PDF.';
      if (typeof window.siteMessagePopup === 'function') window.siteMessagePopup(blocked, 'Pop-up blocked');
      else window.alert(blocked);
      return;
    }
    win.document.open(); win.document.write(html); win.document.close();
  };
}());
