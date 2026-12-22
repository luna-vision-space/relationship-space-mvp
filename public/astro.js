/* Simplified geocentric ecliptic longitude model, orbital elements for epoch 2000 Jan 0.0 UT.
   Includes lunar longitude corrections. Houses, Ascendant, Pluto and precision ephemeris omitted. */
const D=Math.PI/180, norm=a=>(a%360+360)%360, sin=x=>Math.sin(x*D), cos=x=>Math.cos(x*D), ang=(y,x)=>norm(Math.atan2(y,x)/D);
const planets=['Солнце','Луна','Меркурий','Венера','Марс','Юпитер','Сатурн','Уран','Нептун'];
const signs=['Овен','Телец','Близнецы','Рак','Лев','Дева','Весы','Скорпион','Стрелец','Козерог','Водолей','Рыбы'];
function orbital(N,i,w,a,e,M){
 M=norm(M);let E=M+e/D*sin(M)*(1+e*cos(M));
 for(let j=0;j<7;j++)E-=(E-e/D*sin(E)-M)/(1-e*cos(E));
 const xv=a*(cos(E)-e),yv=a*Math.sqrt(1-e*e)*sin(E),v=ang(yv,xv),r=Math.hypot(xv,yv),u=v+w;
 return {x:r*(cos(N)*cos(u)-sin(N)*sin(u)*cos(i)),y:r*(sin(N)*cos(u)+cos(N)*sin(u)*cos(i)),z:r*sin(u)*sin(i),lon:norm(v+w),r};
}
function chart(p){
 if(!p?.birth || p.tz==='' || p.tz==null || !Number.isFinite(Number(p.tz)))return null;
 const ms=Date.parse(p.birth+'T'+(p.time||'12:00')+':00Z')-Number(p.tz)*3600000;
 if(!Number.isFinite(ms))return null;
 const d=(ms-Date.UTC(1999,11,31))/86400000;
 const Ms=norm(356.0470+0.9856002585*d),ws=282.9404+4.70935e-5*d,s=orbital(0,0,ws,1,0.016709-1.151e-9*d,Ms);
 let N=125.1228-0.0529538083*d,w=318.0634+0.1643573223*d,M=norm(115.3654+13.0649929509*d);
 const m=orbital(N,5.1454,w,60.2666,0.0549,M), Lm=N+w+M,Ls=Ms+ws,elong=Lm-Ls,F=Lm-N;
 const moon=ang(m.y,m.x)-1.274*sin(M-2*elong)+0.658*sin(2*elong)-0.186*sin(Ms)-0.059*sin(2*M-2*elong)-0.057*sin(M-2*elong+Ms)+0.053*sin(M+2*elong)+0.046*sin(2*elong-Ms)+0.041*sin(M-Ms)-0.035*sin(elong)-0.031*sin(M+Ms)-0.015*sin(2*F-2*elong)+0.011*sin(M-4*elong);
 const data=[
 [48.3313+3.24587e-5*d,7.0047+5e-8*d,29.1241+1.01444e-5*d,.387098,.205635+5.59e-10*d,168.6562+4.0923344368*d],
 [76.6799+2.46590e-5*d,3.3946+2.75e-8*d,54.8910+1.38374e-5*d,.723330,.006773-1.302e-9*d,48.0052+1.6021302244*d],
 [49.5574+2.11081e-5*d,1.8497-1.78e-8*d,286.5016+2.92961e-5*d,1.523688,.093405+2.516e-9*d,18.6021+.5240207766*d],
 [100.4542+2.76854e-5*d,1.3030-1.557e-7*d,273.8777+1.64505e-5*d,5.20256,.048498+4.469e-9*d,19.8950+.0830853001*d],
 [113.6634+2.38980e-5*d,2.4886-1.081e-7*d,339.3939+2.97661e-5*d,9.55475,.055546-9.499e-9*d,316.9670+.0334442282*d],
 [74.0005+1.3978e-5*d,.7733+1.9e-8*d,96.6612+3.0565e-5*d,19.18171-1.55e-8*d,.047318+7.45e-9*d,142.5905+.011725806*d],
 [131.7806+3.0173e-5*d,1.7700-2.55e-7*d,272.8461-6.027e-6*d,30.05826+3.313e-8*d,.008606+2.15e-9*d,260.2471+.005995147*d]];
 return [norm(s.lon),norm(moon),...data.map(e=>{const o=orbital(...e);return ang(o.y+s.y,o.x+s.x);})];
}
function zodiac(a){return signs[Math.floor(norm(a)/30)]+' '+(norm(a)%30).toFixed(1)+'°'}
const aspectDefs=[[0,'Соединение','Общее усиление и выраженность'],[60,'Секстиль','Тема лёгкого сотрудничества'],[90,'Квадрат','Тема напряжения и различий'],[120,'Трин','Тема естественной согласованности'],[180,'Оппозиция','Тема полярности и баланса']];
function aspects(a,b,hasMoonA,hasMoonB){let out=[];a.forEach((x,i)=>b.forEach((y,j)=>{if((i===1&&!hasMoonA)||(j===1&&!hasMoonB))return;let diff=Math.abs(x-y);diff=Math.min(diff,360-diff);for(const [deg,name,theme] of aspectDefs){const orb=Math.abs(diff-deg);if(orb<=(deg===0||deg===180?6:deg===60?3:5))out.push({i,j,deg,name,theme,orb});}}));return out.sort((x,y)=>x.orb-y.orb)}
if(typeof module!=='undefined')module.exports={chart,aspects,zodiac,planets,norm};
