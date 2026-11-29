/* Flug über Europa – Länder, Hauptstädte, Flaggen und Sehenswürdigkeiten.
   Spielablauf, Flugzeug, Fragen, Start und Ende: gemeinsame Flug-Engine ../shared/flug/flug.js.
   Hier: Länderdaten, Küstenlinien, selbst gezeichnete Flaggen und der Bau der Europakarte. */
import { startKit } from '../shared/kit/kit.js';
import { createFlug, isMobile, shuffle, popOpts } from '../shared/flug/flug.js';
import { landKarte, canvasTex, berge } from '../shared/flug/karte.js';

const THREE = window.THREE;

/* ---------- Grunddaten ---------- */
var LON0=-25,LON1=41,LAT0=34,LAT1=72,KX=1.24,KY=2.0;
var MW=(LON1-LON0)*KX, MH=(LAT1-LAT0)*KY;
function wx(lon){return (lon-8)*KX;}
function wz(lat){return -(lat-53)*KY;}

/* Länder: [id,Name,Dativ,Hauptstadt,capLon,capLat,labLon,labLat,labSize,[Seeds lon,lat,...],Sehenswürdigkeit,Einwohner,(pinLon,pinLat)] */
var DATA=[
['PT','Portugal','Portugal','Lissabon',-9.14,38.72,-8.0,39.6,.55,[-8.1,41.0,-8.3,39.0,-8.1,37.4],'Torre de Belém',10400000],
['ES','Spanien','Spanien','Madrid',-3.70,40.42,-3.8,40.0,1.2,[-7.5,42.9,-4.0,40.6,-5.8,38.6,-3.6,37.5,-1.3,39.3,-1.0,41.9,1.6,41.8,-3.8,43.0],'Prado-Museum',48500000],
['FR','Frankreich','Frankreich','Paris',2.35,48.86,2.3,46.9,1.2,[-3.0,48.1,-0.5,45.8,2.5,47.0,1.6,43.6,5.0,44.0,5.5,47.0,2.8,49.8,6.3,48.7,9.1,42.2],'Eiffelturm',68000000],
['IT','Italien','Italien','Rom',12.5,41.9,12.3,42.8,1.0,[7.5,45.2,10.0,45.8,11.5,44.6,11.2,43.2,13.0,42.3,15.0,41.0,16.3,39.3,16.6,40.9,14.0,37.5,9.0,40.0],'Kolosseum',59000000],
['DE','Deutschland','Deutschland','Berlin',13.4,52.52,10.3,51.0,1.1,[10.6,48.3,9.0,49.0,11.6,49.7,8.2,50.4,10.3,51.5,13.2,51.0,13.3,52.9,9.8,54.0,12.0,54.0,8.3,52.7,9.0,53.2],'Brandenburger Tor',84000000],
['AT','Österreich','Österreich','Wien',16.37,48.21,13.8,47.55,.7,[14.0,47.3,11.3,47.2,16.0,48.1],'Schloss Schönbrunn',9100000],
['CH','Schweiz','der Schweiz','Bern',7.45,46.95,8.2,46.65,.55,[8.2,46.8,9.4,46.6],'Zytglogge-Turm',8900000],
['NL','Niederlande','den Niederlanden','Amsterdam',4.9,52.37,5.6,52.2,.5,[5.5,52.0,6.5,52.7,5.8,51.3],'Anne-Frank-Haus',17900000],
['BE','Belgien','Belgien','Brüssel',4.35,50.85,4.7,50.55,.45,[4.0,51.0,4.9,50.4,5.4,50.9],'Atomium',11800000],
['UK','Vereinigtes Königreich','dem Vereinigten Königreich','London',-0.13,51.51,-2.3,53.3,.75,[-1.5,52.5,-1.8,51.0,-2.2,54.0,-3.8,56.2,-4.2,57.8,-6.4,54.6],'Tower Bridge',68500000],
['IE','Irland','Irland','Dublin',-6.26,53.35,-8.0,53.0,.6,[-8.3,53.8,-8.0,52.4,-9.5,52.9],'Dublin Castle',5300000],
['DK','Dänemark','Dänemark','Kopenhagen',12.57,55.68,9.4,56.1,.5,[9.3,55.5,9.5,56.8,12.0,55.6],'Kleine Meerjungfrau',5900000],
['NO','Norwegen','Norwegen','Oslo',10.75,59.91,9.3,61.8,1.0,[7.5,58.7,9.0,60.8,7.5,62.5,11.5,63.8,13.0,65.5,15.0,67.5,18.5,69.3,24.5,69.8],'Holmenkollen-Sprungschanze',5500000],
['SE','Schweden','Schweden','Stockholm',18.07,59.33,15.5,62.0,1.1,[13.5,56.0,13.0,58.0,14.8,57.5,16.5,59.0,14.8,61.5,17.5,63.0,18.8,65.0,20.5,66.8,19.8,68.2],'Vasa-Museum',10500000],
['FI','Finnland','Finnland','Helsinki',24.94,60.17,26.3,63.5,1.0,[26.0,62.0,26.5,64.5,25.0,66.5,27.5,68.0,22.5,61.0],'Dom von Helsinki',5600000],
['IS','Island','Island','Reykjavik',-21.9,64.15,-18.8,65.1,.75,[-19.0,64.8,-22.0,64.3,-16.0,65.0],'Hallgrímskirkja',390000],
['PL','Polen','Polen','Warschau',21.01,52.23,19.0,52.0,1.0,[16.8,52.2,19.5,52.4,17.5,54.0,20.8,53.7,22.8,52.2,19.5,50.3,22.2,50.2],'Kulturpalast',36600000],
['CZ','Tschechien','Tschechien','Prag',14.42,50.08,15.5,49.75,.7,[15.3,49.8,13.8,49.7],'Karlsbrücke',10900000],
['SK','Slowakei','der Slowakei','Bratislava',17.11,48.15,19.6,48.85,.55,[19.8,48.8,17.5,48.4],'Burg Bratislava',5400000],
['HU','Ungarn','Ungarn','Budapest',19.04,47.5,19.3,47.1,.7,[19.5,47.2,17.5,47.1,21.2,47.5],'Parlamentsgebäude',9600000],
['SI','Slowenien','Slowenien','Ljubljana',14.51,46.05,14.8,46.0,.45,[14.8,46.1],'Drachenbrücke',2100000],
['HR','Kroatien','Kroatien','Zagreb',15.98,45.81,16.4,45.35,.55,[16.0,45.8,18.0,45.4,16.0,43.8,14.5,45.2,17.4,43.1],'Kathedrale von Zagreb',3850000],
['BA','Bosnien und Herzegowina','Bosnien und Herzegowina','Sarajevo',18.41,43.86,17.9,44.15,.5,[17.8,44.2,18.5,43.8],'Baščaršija-Basar',3200000],
['RS','Serbien','Serbien','Belgrad',20.46,44.82,20.8,44.1,.55,[20.0,45.4,20.9,44.0,21.9,43.3],'Festung Kalemegdan',6600000],
['ME','Montenegro','Montenegro','Podgorica',19.26,42.44,19.1,42.8,.4,[19.2,42.7],'Millennium-Brücke',620000],
['AL','Albanien','Albanien','Tirana',19.82,41.33,19.9,40.9,.45,[19.9,41.0,20.0,40.3,19.6,42.0],'Skanderbeg-Platz',2400000],
['MK','Nordmazedonien','Nordmazedonien','Skopje',21.43,42.0,21.8,41.55,.4,[21.7,41.6,22.0,41.2],'Steinerne Brücke',1800000],
['BG','Bulgarien','Bulgarien','Sofia',23.32,42.7,25.2,42.75,.7,[23.2,43.0,25.5,42.7,26.5,43.6],'Alexander-Newski-Kathedrale',6400000],
['RO','Rumänien','Rumänien','Bukarest',26.1,44.43,25.0,45.8,.85,[22.8,45.2,25.0,45.9,26.5,44.8,27.0,46.8,24.0,47.3,23.0,46.3,28.4,44.9],'Parlamentspalast',19000000],
['GR','Griechenland','Griechenland','Athen',23.73,37.98,22.2,39.4,.7,[22.0,39.6,23.5,38.7,22.2,37.6,21.3,38.8,25.2,41.2,24.9,35.2],'Akropolis',10400000],
['TR','Türkei','der Türkei','Ankara',32.85,39.93,33.0,39.2,1.2,[27.6,41.3,28.5,38.8,31.0,39.5,34.0,38.5,36.0,40.2,30.0,37.2,38.0,37.6,39.5,39.8],'Atatürk-Mausoleum',85000000],
['UA','Ukraine','der Ukraine','Kiew',30.52,50.45,31.0,49.0,1.1,[24.0,48.6,25.5,50.3,30.5,50.5,29.5,48.5,32.5,48.8,35.5,49.5,36.5,47.5,33.8,46.5,34.0,45.2,32.0,51.5,31.0,46.9],'Sophienkathedrale',35000000],
['BY','Belarus','Belarus','Minsk',27.56,53.9,28.0,53.4,.7,[27.5,53.7,28.8,55.2,29.5,52.5,26.2,52.8],'Nationalbibliothek',9200000],
['LT','Litauen','Litauen','Vilnius',25.28,54.69,23.8,55.3,.55,[24.5,55.0,23.0,55.5],'Gediminas-Turm',2900000],
['LV','Lettland','Lettland','Riga',24.1,56.95,25.0,56.7,.55,[25.0,56.8,22.5,56.8,26.5,56.5],'Schwarzhäupterhaus',1900000],
['EE','Estland','Estland','Tallinn',24.75,59.44,25.5,58.55,.55,[25.5,58.7,26.5,58.0],'Burg Toompea',1400000],
['RU','Russland','Russland','Moskau',37.62,55.75,36.0,57.5,1.3,[40.0,56.0,39.5,53.0,39.5,50.3,38.0,59.0,36.0,57.5,37.5,61.0,35.0,64.5,34.0,67.5,31.2,59.0,31.8,66.0,21.0,54.7,34.5,53.5],'Basilius-Kathedrale',144000000],
['LU','Luxemburg','Luxemburg','Luxemburg',6.13,49.61,6.1,49.78,.4,[6.1,49.75],'Adolphe-Brücke',660000],
['MD','Moldau','Moldau','Chișinău',28.86,47.01,28.5,47.0,.5,[28.4,47.4,28.7,46.4],'Triumphbogen',2400000],
['XK','Kosovo','Kosovo','Pristina',21.17,42.67,20.9,42.6,.4,[20.8,42.6],'Newborn-Denkmal',1600000],
['MT','Malta','Malta','Valletta',14.51,35.9,14.4,36.25,.45,[14.4,35.9],'St.-Johannes-Kathedrale',540000],
['CY','Zypern','Zypern','Nikosia',33.38,35.17,33.2,35.5,.55,[33.2,35.1],'Venezianische Stadtmauer',920000],
['LI','Liechtenstein','Liechtenstein','Vaduz',9.52,47.14,9.5,47.35,.35,[],'Schloss Vaduz',40000],
['MC','Monaco','Monaco','Monaco',7.42,43.74,7.0,43.5,.35,[],'Casino von Monte-Carlo',39000],
['SM','San Marino','San Marino','San Marino',12.45,43.94,12.45,44.2,.35,[],'Guaita-Turm',34000],
['VA','Vatikanstadt','Vatikanstadt','Vatikanstadt',12.45,41.9,13.6,41.0,.35,[],'Petersdom',800,13.6,41.35],
['AD','Andorra','Andorra','Andorra la Vella',1.52,42.51,1.5,42.85,.35,[],'Casa de la Vall',80000]
];
var C=DATA.map(function(d,i){return {i:i,id:d[0],iso:(d[0]==='UK'?'gb':d[0].toLowerCase()),name:d[1],dat:d[2],cap:d[3],cLon:d[4],cLat:d[5],lLon:d[6],lLat:d[7],lSize:d[8],seeds:d[9],micro:d[9].length===0,lm:d[10],pop:d[11],pLon:(d[12]!==undefined?d[12]:d[4]),pLat:(d[13]!==undefined?d[13]:d[5])};});
var NC=C.length;

/* ---------- Küstenlinien (lon,lat) ---------- */
/* ---------- Küstenlinien (lon,lat) ---------- */
var MAINLAND=[-9.0,37.0,-7.4,37.2,-6.3,36.5,-5.4,36.1,-4.4,36.7,-2.1,36.8,-0.7,37.6,-0.1,38.7,-0.3,39.5,0.8,40.8,3.2,41.8,3.1,43.0,4.5,43.4,6.5,43.1,7.5,43.8,8.8,44.4,10.0,44.0,10.5,43.0,11.2,42.2,12.4,41.5,13.8,41.2,14.3,40.8,15.6,40.0,16.1,38.9,15.7,38.0,16.5,38.4,17.1,39.0,16.6,39.7,17.2,40.4,18.5,40.1,18.3,40.6,17.0,41.1,16.0,41.9,14.5,42.4,13.6,43.5,12.4,44.2,12.3,45.2,13.7,45.7,13.6,45.1,14.5,45.2,15.2,44.2,16.4,43.5,17.5,43.0,18.5,42.4,19.3,41.9,19.5,41.2,19.4,40.4,20.0,39.7,20.7,38.8,21.1,38.3,21.1,37.7,21.7,36.8,22.5,36.4,22.9,36.7,23.1,37.5,23.9,37.7,24.0,38.2,23.2,38.9,22.7,39.5,22.8,40.5,23.5,40.3,24.0,40.0,24.5,40.9,25.6,40.85,26.2,40.6,26.2,40.0,26.6,39.2,26.8,38.4,27.3,37.6,28.0,36.8,29.5,36.2,30.7,36.7,32.0,36.1,34.0,36.2,35.8,36.7,36.2,36.8,41.0,37.0,41.0,69.0,33.0,69.3,31.0,70.2,28.5,71.0,25.8,71.1,23.5,70.6,19.5,70.2,16.5,68.9,14.5,67.9,13.0,66.5,10.8,64.4,8.5,63.5,7.0,62.7,5.2,61.9,4.9,60.8,5.3,59.6,5.5,58.9,6.5,58.1,8.0,58.1,9.5,58.8,10.6,59.5,10.6,59.3,11.3,58.9,11.2,58.3,11.9,57.4,12.5,56.5,12.8,55.7,13.0,55.4,14.2,55.4,14.9,55.8,15.9,56.1,16.3,57.0,16.7,57.7,16.7,58.6,17.9,58.9,18.8,59.7,17.4,60.5,17.3,61.7,18.4,62.8,19.4,63.5,20.9,64.3,21.5,64.8,22.3,65.6,24.2,65.8,25.4,65.1,24.7,64.0,23.3,63.2,21.5,62.5,21.3,61.4,21.5,60.7,22.8,60.0,25.0,60.2,27.0,60.5,28.5,60.6,29.8,60.1,30.3,59.9,29.0,59.6,27.8,59.5,26.0,59.5,24.3,59.4,23.5,59.2,23.5,58.4,23.3,58.0,24.5,58.35,24.35,57.85,24.3,57.3,23.8,56.95,23.0,57.3,22.6,57.7,21.8,57.55,21.0,56.8,21.05,56.1,21.1,55.3,21.0,54.9,19.9,54.6,19.5,54.4,18.8,54.7,18.4,54.8,17.0,54.7,16.0,54.3,14.8,54.0,14.2,53.9,13.3,54.4,12.2,54.2,11.2,54.0,10.8,54.1,10.9,54.4,10.0,54.5,9.6,55.0,10.0,55.4,10.2,56.0,10.3,56.6,10.9,57.2,10.6,57.75,9.5,57.2,8.5,57.1,8.1,56.5,8.1,55.6,8.6,55.0,8.7,54.5,9.0,54.0,8.6,53.9,8.0,53.7,7.2,53.5,6.2,53.4,5.0,53.2,4.7,52.9,4.5,52.3,4.0,52.0,3.5,51.5,2.6,51.1,1.7,50.9,1.5,50.2,0.2,49.7,-1.3,49.7,-1.6,49.7,-1.5,48.7,-2.7,48.7,-3.3,48.8,-4.5,48.7,-4.7,48.3,-4.2,47.9,-3.0,47.6,-2.3,47.1,-1.9,46.4,-1.2,45.6,-1.2,44.7,-1.5,43.6,-1.8,43.4,-3.5,43.5,-5.5,43.6,-8.0,43.7,-9.2,43.2,-8.8,42.0,-8.9,41.0,-8.7,40.0,-9.4,39.2,-9.5,38.7,-9.0,38.5,-8.8,37.9,-8.9,37.0];
var LANDS=[MAINLAND,
[-5.7,50.1,-3.5,50.3,-1.0,50.7,1.3,51.2,1.7,52.7,0.2,53.5,-0.2,54.2,-1.5,55.0,-2.1,56.0,-1.8,57.5,-3.5,57.7,-4.0,58.6,-5.0,58.6,-6.0,57.4,-5.6,56.4,-5.1,55.2,-4.9,54.8,-3.2,54.9,-3.0,53.4,-4.5,53.3,-4.3,52.5,-5.2,51.9,-3.0,51.5,-4.2,51.2],
[-10.0,51.9,-8.0,51.6,-6.0,52.2,-6.0,53.5,-5.5,54.5,-6.5,55.2,-8.2,55.3,-9.9,54.2,-10.3,53.2],
[-24.0,65.5,-22.0,66.4,-18.0,66.2,-14.5,66.4,-13.6,65.0,-16.0,64.2,-20.0,63.4,-22.6,63.8,-22.0,64.5],
[12.4,38.0,15.6,38.3,15.1,36.7,12.5,37.6],
[8.2,41.0,9.7,41.1,9.6,39.2,8.5,39.0],
[8.6,42.5,9.5,43.0,9.5,41.4,8.7,41.5],
[23.5,35.5,26.3,35.3,26.0,35.0,23.6,35.2],
[11.1,55.4,11.9,55.2,12.6,55.6,12.5,56.0,11.6,56.0,11.1,55.8],
[2.4,39.6,3.1,39.95,3.45,39.7,3.0,39.3,2.5,39.4],
[32.3,35.0,33.0,35.4,34.6,35.7,33.9,35.0,32.9,34.6],
[14.2,35.9,14.5,36.05,14.55,35.85,14.35,35.8]];
var BLACKSEA=[29.1,41.2,31.5,41.2,33.0,42.0,34.5,42.0,35.2,42.0,36.5,41.3,38.0,40.9,39.5,41.0,41.0,41.4,41.0,44.0,39.5,44.4,38.0,44.4,37.3,44.9,36.6,45.2,35.0,44.8,33.5,44.5,32.5,45.4,31.5,46.5,30.8,46.5,30.0,45.8,29.7,45.2,29.5,44.8,28.7,44.2,28.1,43.4,27.9,42.7,27.9,42.0,28.5,41.5];

function polyPath(ctx,poly,w,h){
  var n=poly.length/2,pts=[],i;
  for(i=0;i<n;i++){pts.push([(poly[2*i]-LON0)/(LON1-LON0)*w,(LAT1-poly[2*i+1])/(LAT1-LAT0)*h]);}
  ctx.beginPath();
  var m0=[(pts[n-1][0]+pts[0][0])/2,(pts[n-1][1]+pts[0][1])/2];
  ctx.moveTo(m0[0],m0[1]);
  for(i=0;i<n;i++){var a=pts[i],b=pts[(i+1)%n];ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}
  ctx.closePath();
}
function drawLand(ctx,w,h,seaCol,landCol){
  ctx.fillStyle=seaCol;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=landCol;
  LANDS.forEach(function(p){polyPath(ctx,p,w,h);ctx.fill();});
  ctx.fillStyle=seaCol;polyPath(ctx,BLACKSEA,w,h);ctx.fill();
}

/* Flaggen werden selbst gezeichnet – kein Internet nötig */
var flagCache={};
function drawFlag(c){
  var W=300,H=200,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  var x=cv.getContext('2d');
  function R(col,a,b,w,h){x.fillStyle=col;x.fillRect(a,b,w,h);}
  function HS(cols,wt){wt=wt||cols.map(function(){return 1;});var t=wt.reduce(function(a,b){return a+b;},0),y=0;cols.forEach(function(col,i){var h=H*wt[i]/t;R(col,0,y,W,h+1);y+=h;});}
  function VS(cols,wt){wt=wt||cols.map(function(){return 1;});var t=wt.reduce(function(a,b){return a+b;},0),px=0;cols.forEach(function(col,i){var w=W*wt[i]/t;R(col,px,0,w+1,H);px+=w;});}
  function CI(col,cx,cy,r){x.fillStyle=col;x.beginPath();x.arc(cx,cy,r,0,6.2832);x.fill();}
  function PG(col){var pts=Array.prototype.slice.call(arguments,1);if(pts.length===1&&pts[0].length)pts=pts[0];x.fillStyle=col;x.beginPath();x.moveTo(pts[0],pts[1]);for(var i=2;i<pts.length;i+=2)x.lineTo(pts[i],pts[i+1]);x.closePath();x.fill();}
  function ST(col,cx,cy,r,rot){x.fillStyle=col;x.beginPath();for(var i=0;i<10;i++){var rr=i%2?r*0.4:r,a=(rot||-Math.PI/2)+i*Math.PI/5;x.lineTo(cx+rr*Math.cos(a),cy+rr*Math.sin(a));}x.closePath();x.fill();}
  function SH(col,cx,cy,w,h){x.fillStyle=col;x.beginPath();x.moveTo(cx-w/2,cy-h/2);x.lineTo(cx+w/2,cy-h/2);x.lineTo(cx+w/2,cy+h*0.1);x.quadraticCurveTo(cx+w/2,cy+h/2,cx,cy+h/2);x.quadraticCurveTo(cx-w/2,cy+h/2,cx-w/2,cy+h*0.1);x.closePath();x.fill();}
  function NC(bg,fg,inner){R(bg,0,0,W,H);R(fg,0,H*0.41,W,H*0.18);R(fg,W*0.28,0,W*0.18,H);if(inner){R(inner,0,H*0.455,W,H*0.09);R(inner,W*0.325,0,W*0.09,H);}}
  switch(c.id){
  case 'PT':VS(['#006600','#ff0000'],[2,3]);CI('#ffd700',W*0.4,H/2,34);CI('#ff0000',W*0.4,H/2,20);CI('#fff',W*0.4,H/2,10);break;
  case 'ES':HS(['#aa151b','#f1bf00','#aa151b'],[1,2,1]);SH('#aa151b',90,H/2,36,50);R('#f1bf00',78,80,24,10);break;
  case 'FR':VS(['#0055a4','#fff','#ef4135']);break;
  case 'IT':VS(['#009246','#fff','#ce2b37']);break;
  case 'DE':HS(['#000','#dd0000','#ffce00']);break;
  case 'AT':HS(['#ed2939','#fff','#ed2939']);break;
  case 'CH':R('#da291c',0,0,W,H);R('#fff',W*0.43,H*0.2,W*0.14,H*0.6);R('#fff',W*0.34,H*0.43,W*0.32,H*0.14);break;
  case 'NL':HS(['#ae1c28','#fff','#21468b']);break;
  case 'BE':VS(['#000','#fae042','#ed2939']);break;
  case 'UK':R('#012169',0,0,W,H);x.lineCap='butt';x.strokeStyle='#fff';x.lineWidth=34;x.beginPath();x.moveTo(0,0);x.lineTo(W,H);x.moveTo(W,0);x.lineTo(0,H);x.stroke();x.strokeStyle='#c8102e';x.lineWidth=12;x.stroke();R('#fff',0,H*0.37,W,H*0.26);R('#fff',W*0.42,0,W*0.16,H);R('#c8102e',0,H*0.43,W,H*0.14);R('#c8102e',W*0.455,0,W*0.09,H);break;
  case 'IE':VS(['#169b62','#fff','#ff883e']);break;
  case 'DK':NC('#c8102e','#fff');break;
  case 'NO':NC('#ba0c2f','#fff','#00205b');break;
  case 'SE':NC('#006aa7','#fecc00');break;
  case 'FI':NC('#fff','#003580');break;
  case 'IS':NC('#02529c','#fff','#dc1e35');break;
  case 'PL':HS(['#fff','#dc143c']);break;
  case 'CZ':HS(['#fff','#d7141a']);PG('#11457e',0,0,W*0.5,H/2,0,H);break;
  case 'SK':HS(['#fff','#0b4ea2','#ee1c25']);SH('#ee1c25',100,H/2,60,80);R('#fff',94,60,12,40);R('#fff',80,72,40,10);break;
  case 'HU':HS(['#cd2a3e','#fff','#436f4d']);break;
  case 'SI':HS(['#fff','#005da4','#ed1c24']);SH('#005da4',70,45,40,52);R('#fff',60,52,20,6);break;
  case 'HR':HS(['#ff0000','#fff','#171796']);SH('#ff0000',W/2,H/2,50,62);for(var i=0;i<4;i++)for(var j=0;j<4;j++)if((i+j)%2==0)R('#fff',W/2-20+i*10,H/2-24+j*10,10,10);break;
  case 'BA':R('#002395',0,0,W,H);PG('#fecb00',W*0.28,0,W*0.75,0,W*0.75,H);for(var k=0;k<7;k++)ST('#fff',W*0.2+k*26,10+k*28,9);break;
  case 'RS':HS(['#c6363c','#0c4076','#fff']);SH('#c6363c',95,H/2,44,60);break;
  case 'ME':R('#d4af37',0,0,W,H);R('#c40308',10,10,W-20,H-20);CI('#d4af37',W/2,H/2,26);break;
  case 'AL':R('#e41e20',0,0,W,H);x.fillStyle='#000';x.beginPath();x.moveTo(W/2,52);x.lineTo(W/2+44,86);x.lineTo(W/2+30,102);x.lineTo(W/2+10,98);x.lineTo(W/2+34,140);x.lineTo(W/2,126);x.lineTo(W/2-34,140);x.lineTo(W/2-10,98);x.lineTo(W/2-30,102);x.lineTo(W/2-44,86);x.closePath();x.fill();break;
  case 'MK':R('#d20000',0,0,W,H);x.strokeStyle='#ffe600';x.lineWidth=14;for(var a=0;a<8;a++){x.beginPath();x.moveTo(W/2,H/2);var an=a*Math.PI/4;x.lineTo(W/2+400*Math.cos(an),H/2+400*Math.sin(an));x.stroke();}CI('#d20000',W/2,H/2,38);CI('#ffe600',W/2,H/2,32);break;
  case 'BG':HS(['#fff','#00966e','#d62612']);break;
  case 'RO':VS(['#002b7f','#fcd116','#ce1126']);break;
  case 'GR':for(var s=0;s<9;s++)R(s%2?'#fff':'#0d5eaf',0,s*H/9,W,H/9+1);R('#0d5eaf',0,0,H*5/9,H*5/9);R('#fff',H*5/18-9,0,18,H*5/9);R('#fff',0,H*5/18-9,H*5/9,18);break;
  case 'TR':R('#e30a17',0,0,W,H);CI('#fff',108,H/2,44);CI('#e30a17',122,H/2,36);ST('#fff',165,H/2,22,0);break;
  case 'UA':HS(['#0057b7','#ffd700']);break;
  case 'BY':HS(['#c8313e','#4aa657'],[2,1]);R('#fff',0,0,36,H);for(var q=0;q<7;q++){PG('#c8313e',18,q*28+4,30,q*28+14,18,q*28+24,6,q*28+14);}break;
  case 'LT':HS(['#fdb913','#006a44','#c1272d']);break;
  case 'LV':HS(['#9e3039','#fff','#9e3039'],[2,1,2]);break;
  case 'EE':HS(['#0072ce','#000','#fff']);break;
  case 'RU':HS(['#fff','#0039a6','#d52b1e']);break;
  case 'LU':HS(['#ed2939','#fff','#00a1de']);break;
  case 'MD':VS(['#0046ae','#ffd200','#cc092f']);SH('#8a5a2b',W/2,H/2,40,56);break;
  case 'XK':R('#244aa5',0,0,W,H);PG('#d0a650',W*0.3,H*0.55,W*0.4,H*0.42,W*0.55,H*0.38,W*0.7,H*0.5,W*0.6,H*0.65,W*0.42,H*0.68);for(var z=0;z<6;z++)ST('#fff',W*0.2+z*W*0.12,H*0.2,9);break;
  case 'MT':VS(['#fff','#cf142b']);R('#9a9a9a',16,14,22,6);R('#9a9a9a',24,6,6,22);break;
  case 'CY':R('#fff',0,0,W,H);PG('#d57800',W*0.28,H*0.48,W*0.4,H*0.35,W*0.55,H*0.36,W*0.7,H*0.45,W*0.62,H*0.55,W*0.4,H*0.58);x.strokeStyle='#4e5b31';x.lineWidth=7;x.beginPath();x.arc(W/2,H*0.7,32,Math.PI*0.1,Math.PI*0.9);x.stroke();break;
  case 'LI':HS(['#002b7f','#ce1126']);CI('#ffd83d',56,50,16);break;
  case 'MC':HS(['#ce1126','#fff']);R('#ccc',0,H-2,W,2);break;
  case 'SM':HS(['#fff','#5eb6e4']);SH('#d4b24a',W/2,H/2,36,46);break;
  case 'VA':VS(['#ffe000','#fff']);x.strokeStyle='#d4af37';x.lineWidth=7;x.beginPath();x.moveTo(190,60);x.lineTo(250,140);x.stroke();x.strokeStyle='#999';x.beginPath();x.moveTo(250,60);x.lineTo(190,140);x.stroke();R('#ff0',0,0,0,0);break;
  case 'AD':VS(['#10069f','#fedf00','#d50032'],[1,1.2,1]);SH('#d50032',W/2,H/2,34,46);break;
  default:R('#888',0,0,W,H);
  }
  x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=2;x.strokeRect(1,1,W-2,H-2);
  return cv.toDataURL('image/png');
}
function flagURL(c){if(!flagCache[c.id])flagCache[c.id]=drawFlag(c);return flagCache[c.id];}

/* ---------- Karte: Ländergrenzen als Voronoi-Flächen um die Seeds, einmalig in eine Textur gerendert ---------- */
function buildMap(ctx){
  var renderer=ctx.renderer;
  /* Land-Maske */
  var mw=isMobile?2048:3072, mh=Math.round(mw*MH/MW);
  var mc=document.createElement('canvas');mc.width=mw;mc.height=mh;
  drawLand(mc.getContext('2d'),mw,mh,'#000','#fff');

  /* Nachbarschaften für Farbzuweisung */
  var adj=[];for(var a=0;a<NC;a++){adj.push({});}
  for(a=0;a<NC;a++){for(var b=a+1;b<NC;b++){
    var close=false;
    for(var i=0;i<C[a].seeds.length&&!close;i+=2){for(var j=0;j<C[b].seeds.length;j+=2){
      var dx=(C[a].seeds[i]-C[b].seeds[j])*KX,dy=(C[a].seeds[i+1]-C[b].seeds[j+1])*KY;
      if(dx*dx+dy*dy<9.5*9.5){close=true;break;}
    }}
    if(close){adj[a][b]=1;adj[b][a]=1;}
  }}
  var PAL=[0xf6c1c7,0xfbe0a0,0xbfe3b4,0xa9d8ef,0xd7c1ef,0xf9cfa5,0xb8e6dc,0xe9e1a0,0xf2b6d6,0xc9d6f2];
  var order=C.map(function(c){return c.i;}).sort(function(x,y){return Object.keys(adj[y]).length-Object.keys(adj[x]).length;});
  var colOf=new Array(NC);
  order.forEach(function(ci){
    var used=PAL.map(function(){return 0;});
    Object.keys(adj[ci]).forEach(function(n){if(colOf[n]!==undefined)used[colOf[n]]++;});
    var best=0;for(var k=1;k<PAL.length;k++){if(used[k]<used[best])best=k;}
    colOf[ci]=best;
  });
  var pdata=new Uint8Array(64*4);
  for(var c=0;c<NC;c++){var col=new THREE.Color(PAL[colOf[c]]);pdata[c*4]=Math.round(col.r*255);pdata[c*4+1]=Math.round(col.g*255);pdata[c*4+2]=Math.round(col.b*255);pdata[c*4+3]=255;}
  var palTex=new THREE.DataTexture(pdata,64,1,THREE.RGBAFormat,THREE.UnsignedByteType);
  palTex.minFilter=THREE.NearestFilter;palTex.magFilter=THREE.NearestFilter;palTex.needsUpdate=true;

  /* Seeds */
  var seeds=[];
  C.forEach(function(c){for(var i=0;i<c.seeds.length;i+=2){seeds.push(new THREE.Vector4((c.seeds[i]-LON0)*KX,(LAT1-c.seeds[i+1])*KY,c.i,0));}});
  var N=seeds.length;

  /* Pass 1: Ländergrenzen + Farben einmalig in eine Textur rendern */
  var rw=isMobile?1100:1600, rh=Math.round(rw*MH/MW);
  var rt=new THREE.WebGLRenderTarget(rw,rh,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false});
  var vs1='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
  var fs1=[
   'varying vec2 vUv;',
   'uniform sampler2D uPal;',
   'uniform vec4 uSeeds['+N+'];',
   'void main(){',
   ' vec2 p=vec2(vUv.x*'+MW.toFixed(4)+',(1.0-vUv.y)*'+MH.toFixed(4)+');',
   ' float d1=1e5;float c1=0.0;',
   ' for(int i=0;i<'+N+';i++){vec4 s=uSeeds[i];float d=distance(p,s.xy)-s.w;if(d<d1){d1=d;c1=s.z;}}',
   ' float d2=1e5;',
   ' for(int i=0;i<'+N+';i++){vec4 s=uSeeds[i];if(abs(s.z-c1)>0.5){float d=distance(p,s.xy)-s.w;d2=min(d2,d);}}',
   ' float bd=clamp((d2-d1)*0.5/0.25,0.0,1.0);',
   ' vec3 col=texture2D(uPal,vec2((c1+0.5)/64.0,0.5)).rgb;',
   ' gl_FragColor=vec4(col,bd);',
   '}'].join('\n');
  var m1=new THREE.ShaderMaterial({vertexShader:vs1,fragmentShader:fs1,uniforms:{uPal:{value:palTex},uSeeds:{value:seeds}},depthTest:false,depthWrite:false});
  var qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m1));
  renderer.setRenderTarget(rt);renderer.render(qs,qc);renderer.setRenderTarget(null);
  m1.dispose();

  landKarte(ctx,{colTex:rt.texture,maskTex:canvasTex(mc),linien:true});

  /* Minikarte (einmal vorzeichnen) */
  var mm=document.createElement('canvas');mm.width=300;mm.height=Math.round(300*MH/MW);
  drawLand(mm.getContext('2d'),mm.width,mm.height,'#3b9fd8','#9bd68a');
  return {mini:mm};
}

/* Berge: Alpen, Pyrenäen, Skandinavien, Karpaten, Apennin, Dinariden, Balkan, Schottland */
function scenery(ctx){
  berge(ctx.scene,[
    {pts:[6.8,45.5,7.8,46.0,9.5,46.4,11.5,46.9,13.5,47.0,15.0,47.4],step:0.9,h:1.6},
    {pts:[-1.8,43.0,0.5,42.7,3.0,42.5],step:0.9,h:1.2},
    {pts:[6.5,60.5,8.5,62.0,12.0,64.5,15.5,67.5,19.0,68.8],step:1.0,h:1.3},
    {pts:[19.0,49.4,21.5,49.2,24.0,48.2,25.5,46.8,25.5,45.5,23.0,45.3],step:1.0,h:1.0},
    {pts:[9.0,44.5,11.5,43.8,13.5,42.4,15.5,40.8],step:1.0,h:0.8},
    {pts:[15.5,44.5,17.5,43.8,19.5,42.8],step:1.1,h:0.8},
    {pts:[22.5,43.0,26.0,42.8],step:1.1,h:0.7},
    {pts:[-5.5,57.0,-4.0,57.1],step:1.0,h:0.6}
  ],{wx:wx,wz:wz,KX:KX,KY:KY});
}

/* ---------- Fragen ---------- */
function buildQs(c){
  var others=C.filter(function(x){return x!==c;});
  var qs=[];
  qs.push({type:'flag',t:'Welche Flagge gehört zu '+c.dat+'?',ans:c.id,flags:shuffle(shuffle(others).slice(0,3).concat([c]))});
  var caps=shuffle(others.filter(function(x){return x.cap!==c.cap;})).slice(0,3).map(function(x){return x.cap;});
  qs.push({t:'Wie heißt die Hauptstadt von '+c.dat+'?',ans:c.cap,opts:shuffle(caps.concat([c.cap]))});
  var lms=shuffle(others).slice(0,3).map(function(x){return x.lm;});
  qs.push({t:'Welche Sehenswürdigkeit gibt es in '+c.cap+'?',ans:c.lm,opts:shuffle(lms.concat([c.lm]))});
  var po=popOpts(c,200e6);
  qs.push({t:'Wie viele Menschen leben ungefähr in '+c.dat+'?',ans:po.ans,opts:po.opts});
  return qs;
}

const flug = createFlug({
  ziele: C, MW, MH, wx, wz,
  start: { lon: 10, lat: 50.3 },
  rand: { x0: wx(-23.2), x1: wx(38.6), z0: wz(71.2), z1: wz(34.8), text: 'Hier endet die Karte – dreh um! 🔄' },
  flug: { speed: 6.4, turn: 1.3, boost: 1.8, slow: 0.55, rLand: 2.7 },
  buildMap, scenery,
  label: { text: (c) => c.name.replace('Bosnien und Herzegowina', 'Bosnien-Herz.'), y: (c) => 0.75 + c.lSize * 0.25 },
  clouds: { n: 26 },
  flagURL, buildQs,
  sterne2: 3,
  mini: { dot: [5, 3.5], ring: 7 },
  texte: {
    landen: (c) => 'In ' + c.dat,
    gelandet: (c) => 'in ' + c.dat,
    ergebnis: (c) => '<p>🏙️ Die Hauptstadt von ' + c.dat + ' ist <b>' + c.cap + '</b>.</p><p>📍 Dort gibt es: <b>' + c.lm + '</b></p>',
    gewinn: { titel: 'Du bist Europa-Meister!', text: (n) => 'Du hast alle ' + n + ' Länder besucht und ihre Hauptstädte gelernt.' },
    start: '<div class="gt-emoji">✈️🌍</div><h1>Flug über Europa</h1>' +
      '<p>Flieg mit dem Flugzeug über Europa! Folge dem <b>orangen Pfeil</b> zum Ziel-Land, lande bei der <b>roten Kugel</b> (Hauptstadt) und beantworte die Fragen.</p>' +
      '<p class="gt-small">📱 Handy: ◀ ▶ gedrückt halten, 🚀 = schneller<br>💻 Computer: Pfeiltasten oder A/D · W = schneller · Leertaste = landen</p>',
    entfernung: (z, P) => 'ca. ' + (Math.round(Math.hypot(z.pin.x - P.x, z.pin.z - P.z) * 55 / 10) * 10) + ' km',
  },
});

const kit = startKit({
  key: 'europaflug', orientation: 'any', saveKey: 'europaflug_v1',
  pause: flug.pause, resume: flug.resume, sound: { setMuted: flug.setMuted },
});
flug.start(kit);
