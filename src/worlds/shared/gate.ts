/**
 * Runs before first paint on every old-version page. An old version only opens when a visitor came
 * here through the switch or an internal link, which add #enter or #pass. Everyone else, and every
 * refresh, goes to the Street. Plain JavaScript, because it is inlined into the page's head.
 */
export const gate = (street: string) => `(function(){
  var h=/^#(enter|pass)(?:=([a-z]+)(?::([\\d.]+))?)?$/.exec(location.hash),r=document.documentElement;
  var nav=performance.getEntriesByType('navigation')[0],back=nav&&nav.type==='back_forward'&&history.state&&history.state.old;
  if(!h&&!back){r.style.visibility='hidden';location.replace(${JSON.stringify(`${street}#enter=hero`)});return}
  if(!h||h[1]==='pass')r.classList.add('opened');
  if(h){r.dataset.place=h[2]||'';r.dataset.at=h[3]||'0';if(h[1]==='enter')r.classList.add('entering')}
  try{history.replaceState({old:1},'',location.pathname+location.search)}catch(e){}
})();`;
