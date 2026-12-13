(function(){
  var rev=0;
  function mkList(items,fn){
    var ul=document.createElement('ul');
    items.forEach(function(it){
      var li=document.createElement('li');
      fn(li,it);
      ul.appendChild(li);
    });
    return ul;
  }
  function mkLink(text,href){
    var a=document.createElement('a');
    a.textContent=text;
    a.href=href;
    return a;
  }
  function mkButton(text,action){
    var b=document.createElement('button');b.type='button';b.className='panel-control';b.textContent=text;b.addEventListener('click',action);return b;
  }
  function mkSpan(text){
    var s=document.createElement('span');
    s.textContent=text;
    return s;
  }
  function fetchJSON(url,myRev){
    return fetch(url).then(function(r){if(!r.ok)throw Error(r.status);return r.json()}).then(function(d){
      if(myRev!==rev)return null;
      return d;
    }).catch(function(){return null});
  }

  globalThis.AirscanMapDetails={
    route:function(cfg){
      var myRev=++rev;
      var panel=document.getElementById('map-detail');
      if(!panel)return;
      panel.hidden=false;
      panel.textContent='';
      var h=document.createElement('h2');
      h.id='map-detail-title';
      var names={VLC:'Валенсия',BIO:'Бильбао',IBZ:'Ибица',TFN:'Тенерифе-Север',TFS:'Тенерифе-Юг'};
      h.textContent=(names[cfg.origin]||cfg.origin)+' → '+(names[cfg.destination]||cfg.label||cfg.destination)+' ('+cfg.destination+')';
      panel.appendChild(h);
      var body=document.createElement('div');
      body.id='map-detail-body';
      panel.appendChild(body);

      var flights=[...(cfg.flights||[])];
      flights.sort(function(a,b){
        var da=a.date||'';
        var db=b.date||'';
        if(da<db)return -1;
        if(da>db)return 1;
        var ta=a.departureTime||'';
        var tb=b.departureTime||'';
        return ta<tb?-1:ta>tb?1:0;
      });

      var firstFare=mkSpan('');firstFare.className='fare-badge';firstFare.hidden=true;body.appendChild(firstFare);
      if(flights.length){
        var ul=mkList(flights,function(li,f){
          var time=mkSpan(f.departureTime||'Время не указано');time.className='flight-time';
          var flight=mkSpan(f.flightNumber?' · '+f.flightNumber:'');flight.className='flight-number';
          li.append(time,mkSpan(' · '+(f.carrier||'Авиакомпания не указана').replace(/\s+\([A-Z]{3}\)$/, '')),flight);
          if(f.source?.stale)li.appendChild(mkSpan(' · снимок устарел'));
        });
        body.appendChild(ul);
      }else{
        body.appendChild(mkSpan('Нет данных о рейсах'));
      }

      if(cfg.onAirport)body.appendChild(mkButton('Куда дальше из '+cfg.destination,()=>cfg.onAirport(cfg.destination)));
      var hdr=document.createElement('h3');
      hdr.textContent='Цены «от»';
      body.appendChild(hdr);
      var lbl=document.createElement('label');lbl.textContent='Даты';
      var radius=document.createElement('select');radius.setAttribute('aria-label','Диапазон дат для сравнения цен');
      [[0,'Выбранная дата'],[1,'± 1 день'],[3,'± 3 дня'],[5,'± 5 дней']].forEach(([n,text])=>{var o=document.createElement('option');o.value=n;o.textContent=text;radius.appendChild(o);});
      lbl.appendChild(radius);body.appendChild(lbl);
      var output=document.createElement('div');body.appendChild(output);
      var fareRev=0;
      function updateFares(){
        var run=++fareRev;
        var center=Date.parse(cfg.from),d=Number(radius.value)*86400000;
        output.replaceChildren();
        var pending=mkSpan('Проверяю сохранённые цены…');pending.className='fare-note';output.appendChild(pending);
        if(!Number.isFinite(center)){pending.textContent='Выбери дату.';return;}
        var from=new Date(center-d).toISOString().slice(0,10),to=new Date(center+d).toISOString().slice(0,10);
        var params=new URLSearchParams({origin:cfg.origin,destination:cfg.destination,from,to});
        fetchJSON('/api/v1/fares/indicative?'+params,myRev).then(function(data){
          if(myRev!==rev||run!==fareRev)return;
          if(!data){pending.textContent='Не удалось показать цены.';return;}
          var fares=(Array.isArray(data.quotes)?data.quotes:[]).filter(q=>q.currency==='EUR'&&q.kind==='ROUTE_DAY_FROM'&&Number.isFinite(q.amount)&&q.amount>0);
          if(!fares.length){pending.textContent='На эти даты проверенных цен нет.';return;}
          var dayFares=fares.filter(f=>f.date===cfg.from);
          if(dayFares.length){firstFare.hidden=false;firstFare.textContent='На этот день от '+new Intl.NumberFormat('ru',{style:'currency',currency:'EUR',minimumFractionDigits:0}).format(Math.min(...dayFares.map(f=>f.amount)));}
          pending.textContent='Сохранённые цены из календаря. При покупке могут измениться.';
          var euro=new Intl.NumberFormat('ru',{style:'currency',currency:'EUR',minimumFractionDigits:0});
          var dateFmt=new Intl.DateTimeFormat('ru',{timeZone:'UTC',day:'numeric',month:'long'});
          fares.sort((a,b)=>a.amount-b.amount||a.date.localeCompare(b.date));
          output.appendChild(mkList(fares.slice(0,5),function(li,fare){
            var stamp=fare.capturedAt?new Intl.DateTimeFormat('ru',{timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'}).format(new Date(fare.capturedAt)):'';
            li.textContent=dateFmt.format(new Date(fare.date))+' · от '+euro.format(fare.amount)+(fare.source==='VUELING_PUBLIC_CALENDAR'?' · Vueling':'')+(stamp?' · проверено '+stamp:'');
          }));
        });
      }
      radius.addEventListener('change',updateFares);updateFares();

    },
    airport:function(cfg){
      var myRev=++rev;
      var panel=document.getElementById('map-detail');
      if(!panel)return;
      panel.hidden=false;
      panel.textContent='';
      var h=document.createElement('h2');
      h.id='map-detail-title';
      h.textContent='Куда летают из '+(cfg.label||cfg.code)+' ('+cfg.code+')';
      panel.appendChild(h);
      var body=document.createElement('div');
      body.id='map-detail-body';
      panel.appendChild(body);
      body.appendChild(mkSpan('Загрузка направлений…'));

      var url='/api/v1/airport-catalog?origin='+encodeURIComponent(cfg.code);
      fetchJSON(url,myRev).then(function(data){
        if(myRev!==rev)return;
        body.textContent='';
        if(!data){body.appendChild(mkSpan('Не удалось прочитать каталог аэропорта.'));return;}
        if(data.status==='LOADED'&&Array.isArray(data.destinations)&&data.destinations.length){
          var ul=mkList(data.destinations,function(li,d){
            var name=cfg.titleFor?.(d.destination)??d.destination;
            var link=mkLink(name===d.destination?name:name+' ('+d.destination+')','?airport='+encodeURIComponent(d.destination));
            if(cfg.onAirport)link.addEventListener('click',e=>{e.preventDefault();cfg.onAirport(d.destination);});
            li.appendChild(link);
          });
          body.appendChild(mkSpan(data.destinations.length+' прямых направлений. Даты здесь не подтверждены.'));
          var search=document.createElement('input');search.type='search';search.placeholder='Найти город';search.className='onward-filter';search.setAttribute('aria-label','Найти город в списке направлений');
          search.addEventListener('input',()=>{[...ul.children].forEach((li,i)=>{const a=data.destinations[i];li.hidden=!(globalThis.AirScanDay?.matches({destination:a.destination,label:cfg.titleFor?.(a.destination)},search.value)??li.textContent.toLowerCase().includes(search.value.toLowerCase()));});});
          ul.className='onward-list';body.append(search,ul);
        }else{
          body.appendChild(mkSpan('Каталог не загружен'));
        }
      });
    }
  };
})();
