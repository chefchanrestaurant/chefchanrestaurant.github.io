/* ============ POP-UP REMINDER ============
   TURN ON:  delete the two slashes // at the start of the MESSAGE line below,
             then type your reminder between the quotes.
   TURN OFF: put the two slashes back.
   Keep the reminder on one line. Type \n where you want a new line.
   ========================================= */
var MESSAGE = "";
//MESSAGE = "blah blah blah";


(function(){
  if(!MESSAGE) return;
  var KEY='chefchan-alert';
  try{ if(sessionStorage.getItem(KEY)===MESSAGE) return; }catch(e){}
  var d=document.createElement('dialog');
  d.id='notice';
  d.setAttribute('aria-labelledby','notice-h');
  d.innerHTML='<h2 id="notice-h"><b>Important Alert</b></h2><p></p><button type="button" autofocus>OK</button>';
  d.querySelector('p').textContent=MESSAGE;
  function seen(){try{sessionStorage.setItem(KEY,MESSAGE)}catch(e){}}
  d.querySelector('button').onclick=function(){seen();d.close()};
  d.addEventListener('close',seen);
  document.body.appendChild(d);
  d.showModal();
})();
