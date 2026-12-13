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
      h.textContent=cfg.origin+' → '+(cfg.label||cfg.destination)+' ('+cfg.destination+')';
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

      if(flights.length){
        var ul=mkList(flights,function(li,f){
          li.appendChild(mkSpan(f.date+' '+(f.departureTime||'время не указано')+' · '+(f.carrier||'')+(f.flightNumber?' · '+f.flightNumber:'')));
          if(f.source?.stale)li.appendChild(mkSpan(' · снимок устарел'));
        });
        body.appendChild(ul);
      }else{
        body.appendChild(mkSpan('Нет данных о рейсах'));
      }

      var from=cfg.from,to=cfg.to;
      var days=(Date.parse(to)-Date.parse(from))/86400000+1;
      var hdr=document.createElement('h3');
      hdr.textContent='Цены «от» по датам';
      body.appendChild(hdr);
      if(!Number.isFinite(days)||days<1||days>14){
        body.appendChild(mkSpan('Для сравнения цен выбери до 14 дней.'));
        return;
      }
      var pending=mkSpan('Читаю сохранённые цены…');body.appendChild(pending);
      var params=new URLSearchParams({origin:cfg.origin,destination:cfg.destination,from,to});
      fetchJSON('/api/v1/fares/indicative?'+params,myRev).then(function(data){
        if(myRev!==rev)return;
        if(!data){pending.textContent='Не удалось прочитать сохранённые цены.';return;}
        var fares=data.quotes;
        if(!Array.isArray(fares)||!fares.length){
          pending.textContent='На эти даты проверенных цен нет.';
          return;
        }
        pending.textContent='Снимки календаря, не цены конкретных рейсов.';
        var euro=new Intl.NumberFormat('ru',{style:'currency',currency:'EUR',minimumFractionDigits:0});
        var list=[...fares].filter(q=>q.currency==='EUR'&&q.kind==='ROUTE_DAY_FROM'&&Number.isFinite(q.amount)).sort((a,b)=>a.date.localeCompare(b.date));
        body.appendChild(mkList(list,function(li,fare){
          var stamp=fare.capturedAt?new Intl.DateTimeFormat('ru',{timeZone:'Europe/Madrid',dateStyle:'short',timeStyle:'short'}).format(new Date(fare.capturedAt)):'';
          li.textContent=fare.date+' · от '+euro.format(fare.amount)+(fare.source==='VUELING_PUBLIC_CALENDAR'?' · Vueling':'')+(stamp?' · проверено '+stamp:'');
        }));
        body.appendChild(mkLink('Сравнить дешёвые даты','../airscan-fares/index.html?destination='+encodeURIComponent(cfg.destination)+'&focus='+encodeURIComponent(from)+'&flex=3'));
      });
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
            var link=mkLink(name===d.destination?name:name+' ('+d.destination+')','../airscan-airports/index.html?origin='+encodeURIComponent(d.destination));
            li.appendChild(link);
          });
          body.appendChild(mkSpan(data.destinations.length+' прямых направлений по каталогу; это не подтверждение рейса на дату.'));
          body.appendChild(ul);
        }else{
          body.appendChild(mkSpan('Каталог не загружен'));
        }
      });
    }
  };
})();
