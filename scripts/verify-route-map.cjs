/* Run with Node and jsdom installed (see docs/vlc-local-prototype.md). */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const assets = path.resolve(__dirname, "../src/main/resources/META-INF/resources/airscan-map");
const read = (file) => fs.readFileSync(path.join(assets, file), "utf8");
const flush = () => new Promise(resolve => setImmediate(resolve));
const source = {stale: false, capturedAt: "2026-01-01T10:00:00Z"};

async function verify(failGeometry) {
  const d = new JSDOM(read("index.html"), {runScripts:"outside-only",url:"http://localhost:8080/airscan-map/index.html"});
  const w = d.window;
  const el = (id) => w.document.getElementById(id);
  try {
    w.fetch = async (target) => {
      if (target.startsWith("/api/v1/routes/search?")) {
        const confirmed = !target.includes("from=2026-01-02");
        return {ok:true,json:async()=>({origin:"VLC",topologySource:source,destinations:[
          {destination:"BBB", listedCarriers:["Catalog Air"], availability:"UNKNOWN", confirmedDays:[]},
          {destination:"AAA", availability:confirmed?"CONFIRMED":"UNKNOWN",
            confirmedDays:confirmed?[{date:"2026-01-01",carrier:"Example Air",source:{...source,url:"https://www.aena.es/es/infovuelos.html"}}]:[]}
        ]})};
      }
      if (failGeometry) return {ok:false,status:404};
      return {ok:true,json:async()=>target==="airports.json"?
        {VLC:[39.49,-0.48,"Valencia"],AAA:[50,15,"Example A"],BBB:[40,10,"Example B"]}:"M0 0 L40 40 Z"};
    };
    w.eval(read("map.js"));
    await flush();
    assert.ok(el("map").compareDocumentPosition(el("destinations")) & w.Node.DOCUMENT_POSITION_FOLLOWING);
    assert.equal(el("destinations").children.length,2);
    assert.equal(el("map").querySelectorAll("circle").length,failGeometry?0:3);
    assert.match(el("destinations").textContent,/В каталоге: Catalog Air/);
    const scheduled=el("only-scheduled");
    scheduled.checked=true;
    scheduled.dispatchEvent(new w.Event("change"));
    assert.equal(el("destinations").children.length,1);
    scheduled.checked=false;
    scheduled.dispatchEvent(new w.Event("change"));
    const filter = el("filter");
    filter.value = failGeometry?"AAA":"Example A";
    filter.dispatchEvent(new w.Event("input"));
    assert.equal(el("destinations").children.length,1);
    el("destinations").querySelector("button").click();
    assert.equal(el("destinations").querySelector("button").getAttribute("aria-pressed"),"true");
    assert.match(el("selection").textContent,/AAA.*2026-01-01 · Example Air \(Aena\)/);
    assert.equal(!!el("map").querySelector('[data-selected-route="AAA"]'),!failGeometry);
    el("from").value=el("to").value="2026-01-02";
    el("filters").dispatchEvent(new w.Event("submit",{cancelable:true}));
    await flush();
    assert.match(el("selection").textContent,/Нет подтверждённых дат/);
    filter.value = "missing";
    filter.dispatchEvent(new w.Event("input"));
    assert.equal(el("destinations").children.length,0);
    assert.equal(el("empty").hidden,false);
  } finally {w.close();}
}

(async()=>{
  await verify(false);
  await verify(true);
  console.log("PASS: below-map selector, search, highlight, date switch, empty filter and geometry failure.");
})().catch(error=>{console.error(error);process.exitCode=1;});
