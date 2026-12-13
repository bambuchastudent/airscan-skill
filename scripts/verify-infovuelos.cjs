/* Independently authored structural exercise, not a copied Aena fixture. */
const assert=require("node:assert/strict");
const {JSDOM}=require("jsdom");
const collect=require("./export-aena-infovuelos.js");
const source="https://www.aena.es/es/infovuelos.html";
const row=(flight,carrier,dest,status="")=>
  '<div class="fila"><div class="desktop"><div class="linea micro"><div class="hora"><span>21:08</span></div>'
  + '<div class="vuelo">'+flight+'</div><div class="comp"><img alt="'+carrier+'"></div>'
  + '<div class="origen-destino">Example ('+dest+')</div><div class="estadovuelo">'+status+'</div>'
  + '</div></div></div>';
const doc=new JSDOM('<input id="Salidasen la red Aena:" value="Valencia">'
  + '<input id="fecha" value="14/12/2026 - 15/12/2026">'
  + '<div id="infovuelos-info">20 vuelos con las características buscadas Desde 14/12/2026 hasta 15/12/2026</div>'
  + '<div class="listado"><div class="day separador">14/12/2026</div>'
  + row("ABC10","Example Air","BBB")+row("ABC10","Example Air","BBB")
  + row("ABC99","Not a positive","CCC","Cancelado")+row("XYZ12","Partner Air","BBB")
  + '</div><div class="listado"><div class="day separador">15/12/2026</div>'+row("ABC13","Example Air","DDD")+'</div>').window.document;
const result=collect(doc,source,new Date("2026-12-13T20:01:00Z"));
assert.deepEqual([result.reportedRows,result.renderedRows,result.skippedRows,result.collapsedRows,result.dates.length],[20,5,1,1,3]);
assert.equal(result.coverage,"POSITIVE_ONLY");
assert.deepEqual(result.dates.map(r=>[r.flightNumber,r.departureTime]),
  [["ABC10","21:08"],["XYZ12","21:08"],["ABC13","21:08"]]);
assert.deepEqual(result.dates.map(r=>[r.destination,r.carrier,r.date]),
  [["BBB","Example Air","2026-12-14"],["BBB","Partner Air","2026-12-14"],["DDD","Example Air","2026-12-15"]]);
assert.throws(()=>collect(doc,"https://www.aena.es/es/otra.html"));
doc.getElementById("fecha").value="14/12/2026 - 17/12/2026";
assert.throws(()=>collect(doc,source),/Buscar/);
console.log("PASS Infovuelos exporter: date boundaries, partial snapshot, dedup, labels, cancellations and stale filter guard.");

const blankCarrier=new JSDOM('<input id="Salidasen la red Aena:" value="Valencia"><input id="fecha" value="14/12/2026 - 14/12/2026"><div id="infovuelos-info">1 vuelos con las características buscadas Desde 14/12/2026 hasta 14/12/2026</div><div class="listado"><div class="day separador">14/12/2026</div>'+row("ABC999","-","LYS")+'</div>');
assert.deepEqual(collect(blankCarrier.window.document,source,new Date("2026-12-13T20:01:00Z")).dates, [{destination:"LYS",carrier:"Не указана",date:"2026-12-14",flightNumber:"ABC999",departureTime:"21:08"}]);
blankCarrier.window.close();
console.log("PASS missing carrier remains a visible observation, with no guessed airline.");
