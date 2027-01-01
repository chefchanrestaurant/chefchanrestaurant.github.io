(function(){
  var $=function(s){return document.querySelector(s)};
  var all=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

  // Build the menu rows from the plain lines in the HTML: number | name | price | price
  all('script[type="text/menu"]').forEach(function(block){
    var prefix=block.dataset.slipPrefix||'';
    var sizes=block.dataset.slipSizes?block.dataset.slipSizes.split(', '):[];
    var add=function(parent,tag,cls,text){
      var el=document.createElement(tag); if(cls)el.className=cls; if(text!==undefined)el.textContent=text;
      parent.appendChild(el); return el;
    };
    block.textContent.split('\n').forEach(function(line){
      if(!line.trim())return;
      var f=line.split('|').map(function(x){return x.trim()});
      var num=f[0], name=f[1], prices=f.slice(2);
      var full=num?num.replace('*','')+'. '+name:name;
      if(num.charAt(0)==='*')full='*'+full;
      var row=document.createElement('div');
      row.className='row item'+(num.charAt(0)==='*'?' spicy':'');
      row.dataset.num=num.replace('*',''); row.dataset.full=full;
      add(row,'span','num',num); add(row,'span','name',name);
      prices.forEach(function(p,i){
        if(!p)return;
        if(p==='N/A'){add(row,'span','price na',p);return}
        var cut=p.indexOf(' '), value=cut<0?p:p.slice(0,cut), label=cut<0?'':p.slice(cut+1);
        var item=prefix+full+(label?' '+label:sizes[i]?' ('+sizes[i]+')':'');
        var b=add(row,'button'); b.type='button';
        b.className='price'+(prices.length===1&&!sizes.length?' wide':'');
        b.dataset.item=item; b.dataset.price=value;
        b.setAttribute('aria-label','Add '+item+', '+value);
        if(label)add(b,'small','',label);
        add(b,'span','v',value);
      });
      block.parentNode.insertBefore(row,block);
    });
  });

  // Search by item number or name
  var box=$('#find'), none=$('.none');
  box.addEventListener('input',function(){
    var q=box.value.trim().toLowerCase(), hits=0;
    var byNum=/^(no\.?\s*)?d?\d+$/.test(q), n=q.replace(/^no\.?\s*/,'');
    all('.sheet').forEach(function(s){
      var shown=0;
      all('.item',s).forEach(function(r){
        var num=r.dataset.num.toLowerCase().replace('no.','');
        var ok=!q||(byNum?num===n:r.querySelector('.name').textContent.toLowerCase().indexOf(q)>-1);
        r.hidden=!ok; if(ok)shown++;
      });
      s.hidden=!shown; hits+=shown;
    });
    none.hidden=hits>0;
    if(q) window.scrollTo(0,$('.tools').offsetTop);
  });

  // Order slip (kept in cents so the math is exact)
  // One planner shared by every menu page
  var KEY='chefchan-slip', slip={};
  function load(){try{slip=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}}
  load();
  var dlg=$('#slip'), list=$('#slip ul'), bar=$('.slip-bar');
  // Long description while empty, short reminder once something is added
  var desc=$('#slip-h').nextElementSibling, intro=desc.innerHTML;
  var money=function(c){return (c/100).toFixed(2)};
  // Customer's own notes: saved like the items, erased only by "Clear planner"
  var NOTES='chefchan-notes';
  var label=document.createElement('label'); label.className='notes'; label.textContent='Notes';
  var note=document.createElement('textarea'); note.rows=1;
  note.placeholder='Ex: no onions';
  label.appendChild(note);
  list.parentNode.insertBefore(label,list.nextSibling);
  // One line when empty, grows downward as the customer types
  function grow(){
    if(!note.offsetParent)return; // hidden: sized when the planner opens
    note.style.height='auto';
    note.style.height=(note.scrollHeight+note.offsetHeight-note.clientHeight)+'px';
  }
  window.addEventListener('resize',grow);
  window.addEventListener('load',grow);
  function loadNote(){try{var v=localStorage.getItem(NOTES)||'';if(note.value!==v)note.value=v}catch(e){}grow()}
  note.addEventListener('input',function(){grow();try{localStorage.setItem(NOTES,note.value)}catch(e){}});
  loadNote();
  function draw(){
    var count=0,sum=0, scrolled=list.scrollTop; list.textContent='';
    Object.keys(slip).forEach(function(k){
      var it=slip[k]; count+=it.q; sum+=it.q*it.c;
      var li=document.createElement('li');
      li.innerHTML='<span></span><b></b><span class="qty"><button type="button" data-d="-1" aria-label="One fewer">−</button><span></span><button type="button" data-d="1" aria-label="One more">+</button></span>';
      li.children[0].textContent=k.split('|')[0];
      li.children[1].textContent=money(it.q*it.c);
      li.children[2].children[1].textContent=it.q;
      all('button',li).forEach(function(b){b.onclick=function(){
        it.q+=+b.dataset.d; if(it.q<1)delete slip[k]; draw();
      }});
      list.appendChild(li);
    });
    $('#count').textContent=count?'Your order: '+count+(count>1?' items':' item'):'Click a price to add to your planner';
    $('#sum').textContent=count?money(sum):'';
    $('#total').textContent=money(sum);
    $('#slip-h').textContent='Your items ('+count+')';
    if(count) desc.textContent='Call us when you are ready to order';
    else desc.innerHTML=intro;
    list.scrollTop=scrolled; // stay where the customer was in a long list
    try{localStorage.setItem(KEY,JSON.stringify(slip))}catch(e){}
  }
  all('button.price').forEach(function(b){
    b.addEventListener('click',function(){
      var k=b.dataset.item+'|'+b.dataset.price;
      slip[k]=slip[k]||{q:0,c:Math.round(parseFloat(b.dataset.price)*100)};
      slip[k].q++; draw();
      reveal(k);
      b.classList.add('added'); setTimeout(function(){b.classList.remove('added')},500);
    });
  });
  // Scroll the planner's list (not the page) to the item just added
  function reveal(k){
    var li=list.children[Object.keys(slip).indexOf(k)];
    var top=li.offsetTop, end=top+li.offsetHeight;
    if(top<list.scrollTop) list.scrollTop=top;
    else if(end>list.scrollTop+list.clientHeight) list.scrollTop=end-list.clientHeight;
  }
  // Wide screens: the planner sits on the right. Small screens: bottom bar and pop-up.
  var main=$('#main'), tools=$('.tools'), content=$('.slip');
  var layout=document.createElement('div'), side=document.createElement('aside');
  layout.className='order-layout'; side.className='slip-side';
  side.setAttribute('aria-labelledby','slip-h');
  main.parentNode.insertBefore(layout,main);
  layout.appendChild(main); layout.appendChild(side);
  var wide=window.matchMedia('(min-width:960px)');
  function place(){
    if(wide.matches){ if(dlg.open)dlg.close(); side.appendChild(content) }
    else dlg.appendChild(content);
    grow();
  }
  wide.addEventListener('change',place);
  place();
  // The planner sticks just under the search bar, whatever its height
  function measure(){document.documentElement.style.setProperty('--tools',tools.offsetHeight+'px')}
  window.addEventListener('resize',measure);
  window.addEventListener('load',measure);
  measure();

  // Clear label so customers know the bar opens the planner
  var open=document.createElement('span'); open.className='open'; open.textContent='Open planner ▲';
  bar.querySelector('button').appendChild(open);
  // The notes box is skipped while opening, so phones don't pop up the keyboard
  bar.querySelector('button').onclick=function(){note.disabled=true;dlg.showModal();note.disabled=false;grow()};
  $('#close').onclick=function(){dlg.close()};
  // Tap outside the white box to go back to the menu
  var outside=function(e){var r=dlg.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};
  var startedOutside=false;
  dlg.addEventListener('pointerdown',function(e){startedOutside=outside(e)});
  dlg.addEventListener('click',function(e){if(e.target===dlg&&startedOutside&&outside(e))dlg.close()});
  $('#clear').onclick=function(){if((Object.keys(slip).length||note.value)&&confirm('Are you sure you want to clear your planner...double sure?')){
    slip={}; note.value=''; grow(); try{localStorage.removeItem(NOTES)}catch(e){} draw()}};
  draw();
  // Pick up changes made on the other menu (Back button or another tab)
  window.addEventListener('pageshow',function(){load();loadNote();draw()});
  window.addEventListener('storage',function(){load();loadNote();draw()});
})();
