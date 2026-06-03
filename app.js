const $ = (id)=>document.getElementById(id);
const demoCode = {
  python: `score = [89, 76, 91, 60]\nfor i in range(len(score))\n    if score[i] >= 80:\n        print("优秀", score[i])`,
  c: `#include <stdio.h>\nint main(){\n    int a[3] = {1,2,3};\n    for(int i=0;i<=3;i++){\n        printf("%d\\n", a[i])\n    }\n    return 0;\n}`,
  javascript: `let total = 0\nconst nums = [1,2,3]\nfor (let i = 0; i <= nums.length; i++) {\n  total += nums[i]\n}\nconsole.log(totle)`
};
function analyzeCode(code, lang, type){
  const issues=[]; const suggestions=[]; let score=100;
  const lines = code.split(/\n/);
  if(!code.trim()){return {score:0, level:'未输入', issues:['未检测到代码内容。'], suggestions:['请粘贴待检查代码后重新分析。']};}
  if(lang==='python'){
    lines.forEach((line,idx)=>{ const t=line.trim();
      if((t.startsWith('for ')||t.startsWith('if ')||t.startsWith('while ')||t.startsWith('def ')) && !t.endsWith(':')){issues.push(`第${idx+1}行控制语句缺少冒号。`);score-=18;suggestions.push(`在第${idx+1}行语句末尾补充冒号。`)}
      if(/^\t+ +|^ +\t+/.test(line)){issues.push(`第${idx+1}行混用了Tab和空格，可能导致缩进错误。`);score-=10;suggestions.push('统一使用4个空格缩进。')}
    });
    if(/range\(len\(/.test(code)){suggestions.push('可将range(len(list))改为enumerate(list)，提升可读性。')}
  }
  if(lang==='c'){
    lines.forEach((line,idx)=>{ const t=line.trim();
      if((t.startsWith('printf')||t.includes('=')) && !/[;{}]$/.test(t)){issues.push(`第${idx+1}行疑似缺少分号。`);score-=15;suggestions.push(`检查第${idx+1}行语句末尾是否需要分号。`)}
      if(/for\s*\([^;]+;[^;]*<=\s*\d+/.test(t)){issues.push(`第${idx+1}行循环边界可能导致数组越界。`);score-=18;suggestions.push('数组下标从0开始，循环条件通常应写为i < 数组长度。')}
    });
    if(!/return\s+0\s*;/.test(code)){suggestions.push('main函数末尾建议保留return 0;，便于体现程序正常结束。')}
  }
  if(lang==='javascript'){
    lines.forEach((line,idx)=>{ const t=line.trim();
      if(/<=\s*\w+\.length/.test(t)){issues.push(`第${idx+1}行使用<=length可能访问到undefined。`);score-=18;suggestions.push('遍历数组时通常使用i < nums.length。')}
    });
    const names=[...code.matchAll(/\b(let|const|var)\s+([A-Za-z_$][\w$]*)/g)].map(m=>m[2]);
    const used=[...code.matchAll(/\b[A-Za-z_$][\w$]*\b/g)].map(m=>m[0]);
    used.forEach(u=>{ if(u==='totle' && names.includes('total')){issues.push('变量totle疑似拼写错误，应为total。');score-=16;suggestions.push('统一变量命名，避免total/totle这类相似拼写。')} });
  }
  if(lines.length>60){score-=6;suggestions.push('代码较长，建议拆分函数并为关键逻辑添加注释。')}
  if(!issues.length){issues.push('未发现明显语法或边界问题。');suggestions.push('建议继续使用边界测试样例验证程序正确性。')}
  score=Math.max(0,Math.min(100,score));
  const level = score>=85?'良好':score>=65?'需修改':'高风险';
  return {score,level,issues:[...new Set(issues)],suggestions:[...new Set(suggestions)]};
}
function renderResult(report){
  $('scoreBadge').textContent = `${report.score}分 · ${report.level}`;
  $('statusText').textContent = report.level;
  const cls = report.score<65?'danger':report.score>=85?'ok':'';
  $('result').innerHTML = `<div class="result-block ${cls}"><h3>一、问题定位</h3><ul>${report.issues.map(i=>`<li>${i}</li>`).join('')}</ul></div><div class="result-block"><h3>二、修改建议</h3><ul>${report.suggestions.map(i=>`<li>${i}</li>`).join('')}</ul></div><div class="result-block"><h3>三、学习提示</h3><p>本次分析优先处理语法、循环边界、变量拼写和缩进问题。提交作业前建议补充最小测试样例、边界样例和异常样例。</p></div>`;
}
function saveHistory(report){
  const item={time:new Date().toLocaleString(),lang:$('language').value,score:report.score,level:report.level};
  const arr=JSON.parse(localStorage.getItem('debug_history')||'[]'); arr.unshift(item); localStorage.setItem('debug_history',JSON.stringify(arr.slice(0,8))); renderHistory();
}
function renderHistory(){
  const arr=JSON.parse(localStorage.getItem('debug_history')||'[]');
  $('history').innerHTML = arr.length? arr.map(i=>`<div class="history-item"><strong>${i.lang.toUpperCase()} · ${i.score}分</strong><small>${i.time}</small><p>${i.level}</p></div>`).join(''):'暂无历史记录。';
}
$('loadDemo').onclick=()=>{$('codeInput').value=demoCode[$('language').value]};
$('analyzeBtn').onclick=()=>{const r=analyzeCode($('codeInput').value,$('language').value,$('problemType').value);renderResult(r);saveHistory(r)};
$('clearBtn').onclick=()=>{$('codeInput').value='';$('result').className='result-empty';$('result').textContent='输入代码后点击“开始智能分析”，系统将生成错误定位、原因解释和修改建议。';$('scoreBadge').textContent='未评分';$('statusText').textContent='待分析'};
$('resetHistory').onclick=()=>{localStorage.removeItem('debug_history');renderHistory()};
$('exportBtn').onclick=()=>{const text=$('result').innerText||'暂无分析结果';const blob=new Blob([text],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Debug分析报告.txt';a.click();URL.revokeObjectURL(a.href)};
$('language').onchange=()=>{$('codeInput').value=demoCode[$('language').value]};
renderHistory();
