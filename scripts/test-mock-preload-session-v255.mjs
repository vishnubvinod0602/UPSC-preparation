import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('public/index.html','utf8');
const gs=fs.readFileSync('backend/apps-script/Google_Apps_Script_Backend.gs','utf8');
assert.match(html,/const AUTHENTIC_PYQ_SESSION_KEY='upsc_active_pyq_mock_v256'/);
assert.match(html,/sessionStorage\.setItem\(AUTHENTIC_PYQ_SESSION_KEY,JSON\.stringify\(\{mock:r,answers:\{\}\}\)\)/);
assert.ok(html.indexOf('renderAuthenticPyqMock(r);') < html.indexOf("gas('startPyqMock',{attemptId:r.attemptId})"));
assert.match(html,/document\.addEventListener\('DOMContentLoaded',\(\)=>setTimeout\(restoreAuthenticPyqSession,0\)\)/);
assert.match(html,/el\.addEventListener\('change',saveAuthenticPyqSession\)/);
assert.match(html,/sessionStorage\.removeItem\(AUTHENTIC_PYQ_SESSION_KEY\)/);
assert.match(gs,/function startPyqMock_\(user,args\)/);
assert.match(gs,/if\(action==="startPyqMock"\)return startPyqMock_/);
assert.match(gs,/if\(String\(row\[3\]\)\)\{/);
assert.match(gs,/return \{ok:true,startedAt:existing,deadlineAt:existing\+120\*60000,durationMinutes:120,resumed:true\}/);
assert.match(gs,/mockSh\.appendRow\(\[id,String\(user\.id\),paper,"","",JSON\.stringify\(snapshot\.map\(q=>q\.id\)\)/);
assert.match(gs,/sh\.getRange\(idx\+2,4\)\.setValue\(new Date\(now\)\.toISOString\(\)\)/);
console.log('v258 automatic expiry submission and retry checks passed');

assert.match(html,/const quietMockRequest=\['createPyqMock','startPyqMock','submitPyqMock','getPyqMockHistory'\]/);
assert.match(html,/if\(!quietMockRequest\)beginTrackedRequest\(\)/);
assert.match(html,/timed out\. Your mock remains saved in this browser session/);
assert.match(html,/Retry submission/);
assert.match(html,/authenticPyqSubmitInFlight/);

const fetchTracker=html.slice(html.indexOf('window.fetch=function(input,init)'),html.indexOf('})();',html.indexOf('window.fetch=function(input,init)')));
assert.match(fetchTracker,/const mockApi=/);
assert.match(fetchTracker,/const tracked=!mockApi/);
assert.match(gs,/alreadySubmitted:true/);
assert.match(gs,/const savedResult=JSON\.parse\(String\(row\[7\]\|\|"\{\}"\)\)/);

assert.match(html,/if\(activeAuthenticPyqMock\)\{status\.textContent='An attempt is already active/);
assert.match(html,/finally\{if\(startButton\)startButton\.disabled=!!activeAuthenticPyqMock;\}/);

assert.match(html,/function scheduleAuthenticPyqAutoSubmitRetry\(\)/);
assert.match(html,/const remaining=28000-elapsed/);
assert.match(html,/if\(forceExpiry\)\{\s*scheduleAuthenticPyqAutoSubmitRetry\(\)/);
assert.match(html,/String\(fn\)==='submitPyqMock'\?12000/);
assert.match(html,/clearAuthenticPyqAutoSubmitRetry\(\);\s*status\.textContent=`Submitted/);
