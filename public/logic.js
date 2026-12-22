/* Comparison statuses are descriptive, not a predictive/clinical score.
   Each structured answer stores option index, not translated text. */
function compareAnswers(groups,me,confirmed,draft={}){
 const safe=o=>o&&typeof o==='object'?o:{};
 return groups.map(g=>{
  const rows=g.qs.map(q=>{
   const id=q[0],a=safe(me)[id],c=safe(confirmed)[id],p=safe(draft)[id],provisional=!c&&!!p,b=c||p;
   const valid=v=>v&&Number.isInteger(v.choice)&&v.choice>=0&&v.choice<q[2].length;
   const status=!valid(a)||!valid(b)?'unknown':a.choice===b.choice?'aligned':'discuss';
   return{id,q,a,b,status,provisional};
  });
  return{name:g.name,icon:g.icon,rows,aligned:rows.filter(r=>r.status==='aligned').length,discuss:rows.filter(r=>r.status==='discuss').length,unknown:rows.filter(r=>r.status==='unknown').length,provisional:rows.filter(r=>r.provisional&&r.status!=='unknown').length};
 });
}
if(typeof module!=='undefined')module.exports={compareAnswers};
