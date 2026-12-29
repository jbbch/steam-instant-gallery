const vm=require('vm'),fs=require('fs'),assert=require('assert');
const code=name=>fs.readFileSync('extension/'+name+'.js','utf8');
const prefs={},toggle={},statusLine={},browser={storage:{local:{get:async defaults=>({...defaults,...prefs}),set:async value=>Object.assign(prefs,value)}}};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 vm.runInNewContext(code('options'),{browser,document:{querySelector:s=>s==='#hd'?toggle:statusLine}});
 await tick();assert(toggle.checked);
 for (const hd of [false,true]){
 toggle.checked=hd;await toggle.onchange();assert.equal(prefs.hd,hd);
 const main={style:{},appendChild(){}},box=()=>({style:{},setAttribute(){},appendChild(){},matches:()=>false});
 const root={dataset:{},classList:{contains:()=>true},querySelector:s=>s.endsWith('itemview')?main:box()};
 const gallery={previousElementSibling:root,getAttribute:()=>JSON.stringify({screenshots:[{standard:'https://shared.fastly.steamstatic.com/apps/123/600x338.jpg',full:'https://shared.fastly.steamstatic.com/apps/123/1920x1080.jpg'}]})};
 vm.runInNewContext(code('gallery'),{browser,document:{head:box(),createElement:box,cookie:'bGameHighlightAutoplayDisabled=true',querySelector:s=>s.startsWith('link')?null:gallery},screen:{width:1440},location:{pathname:'/app/123/'},navigator:{},URL,setTimeout(){},window:{addEventListener(){}},MutationObserver:class{observe(){}disconnect(){}}});
 await tick();assert.equal(main.style.backgroundImage.includes('1920x1080'),hd);assert(main.style.backgroundImage.includes('600x338'));console.log('HD',hd,'passed')
 }
})();
