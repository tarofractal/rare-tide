import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as quiz from '../src/quiz.js'
import {QUESTION_PACKS} from '../src/questions.js'

// Exercise the production scene loop with a manual clock, no GPU or audio.
const page = readFileSync(new URL('../src/index.html',import.meta.url),'utf8')
const source = page.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/gm,'')
function game(phone=false,storage){
  const noop=()=>{}
  const ctx=new Proxy({}, {get:()=>()=>({addColorStop:noop})})
  const elements={}
  const get=selector=>elements[selector]??={
    style:{setProperty:noop},setAttribute:noop,removeAttribute:noop,select:noop,focus:noop,getContext:()=>ctx,
    clientWidth:phone?390:960,setPointerCapture:noop,releasePointerCapture:noop,hasPointerCapture:()=>true,
    getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})
  }
  let now=0,frame
  const sandbox={
    ...quiz, QUESTION_PACKS, localStorage:storage, document:{createElement:()=>({getContext:()=>ctx}),querySelector:get,addEventListener:noop},window:{addEventListener:noop,matchMedia:()=>({matches:phone})},
    performance:{now:()=>now},requestAnimationFrame:f=>{frame=f},Image:class{naturalWidth=971}
  }
  const api=runInNewContext(source+'\n;({grip, viewAt, farY, bedY, isQuiet, batPaths, frightAt, zoneAt, crossSection, get scanDepth(){return scanDepth}, get sparkCount(){return particles.length}, ask, get phase(){return phase},get depth(){return depth}, swingLimit,setPack(q){questions=q}})',sandbox)
  const tick=ms=>frame(now+=ms)
  get('#start').onclick()
  tick(500);tick(1300)
  assert.equal(api.phase,'ask')
  return {api,tick,get}
}

test('Eight rounds resolve only after movement, preserve depth on misses and allow scenic view',()=>{
  for(const pack of QUESTION_PACKS){
    const stored=new Map()
    const storage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)}
    const {api,tick,get}=game(true,storage)
    api.setPack(pack)
    let sum=0
    for(const [i,q] of pack.entries()){
      const rail=get('#questionScale').innerHTML
      assert.equal((rail.match(/class="done"/g)||[]).length,i)
      assert.equal((rail.match(/class="next"/g)||[]).length,7-i)
      assert.ok(rail.includes('<i class="now"><b>Q'+(i+1)+'</b></i>'))
      const previous=sum
      if(i===3) tick(20100)
      else if(i===5) get('#skip').onclick()
      else{
        const field=get('input')
        field.value='invalid'
        get('#send').onclick()
        assert.equal(api.phase,'ask')
        const value=q.answers.at(-1).name
        field.value=value
        field.oncompositionstart()
        field.onkeydown({key:'Enter'})
        assert.equal(api.phase,'ask')
        field.oncompositionend()
        if(i%2) field.onkeydown({key:'Enter',preventDefault(){}})
        else get('#send').onclick()
        sum+=quiz.evaluateAnswer(q,value).gain
      }
      assert.equal(api.phase,'fall')
      tick(2300)
      assert.equal(api.phase,'land')
      assert.equal(get('#questionScale').innerHTML,rail)
      assert.equal(api.depth,sum)
      const firstView=sum>=3200&&previous<3200
      tick(600)
      if(firstView){
        assert.equal(api.phase,'land')
        assert.equal(get('#reveal').hidden,true)
        tick(1500)
      }
      tick(500)
      assert.equal(api.phase,'reveal')
      get('#next').onclick()
    }
    assert.equal(api.phase,'end')
    assert.deepEqual(JSON.parse(stored.get('kotora.record.1')),{best:sum,count:1})
    const replay=game(true,storage)
    assert.equal(replay.get('#best').textContent,sum.toLocaleString('ja-JP')+' m')
    get('#look').onclick();tick(30)
    assert.equal(api.phase,'vista')
    assert.equal(+get('#strata').max,sum)
    get('#strata').value=0;get('#strata').oninput()
    for(let j=0;j<20;j++)tick(50)
    assert.equal(api.scanDepth,0)
    assert.equal(api.depth,sum)
    get('#back').onclick()
    assert.equal(api.phase,'end')
    assert.deepEqual(JSON.parse(stored.get('kotora.record.1')),{best:sum,count:1})
  }
})

test('Pointer capture, release and pendulum return',()=>{
  const {api,get,tick}=game()
  const canvas=get('canvas')
  const event={button:0,pointerId:1,clientX:480,clientY:215,preventDefault(){}}
  canvas.onpointerdown(event)
  event.clientX=810
  canvas.onpointermove(event)
  for(let i=0;i<24;i++)tick(16)
  assert.ok(api.grip().x>680)
  canvas.onpointerup(event)
  for(let i=0;i<100;i++)tick(16)
  assert.ok(api.grip().x<480)
  assert.ok(api.viewAt(0)<api.viewAt(1500)&&api.viewAt(1500)<api.viewAt(4000))
})

test('Portrait limits swing and accepts a touch release without opening the keyboard',()=>{
  const {api,get,tick}=game(true)
  const canvas=get('canvas')
  assert.ok(api.swingLimit()<.4)
  let focused=false
  get('input').focus=()=>{focused=true}
  const event={button:0,pointerType:'touch',pointerId:11,clientX:480,clientY:215,preventDefault(){}}
  canvas.onpointerdown(event)
  event.clientX=660
  canvas.onpointermove(event)
  for(let i=0;i<30;i++)tick(16)
  assert.ok(api.grip().x>500&&api.grip().x<605)
  canvas.onpointerup(event)
  assert.equal(focused,false)
})

test('Far strata scroll more slowly than the visible fossil beds over all 4,000 metres',()=>{
  const {api}=game()
  let previous=api.farY(0)
  for(let m=1;m<=4000;m++){
    const y=api.farY(m)
    assert.ok(y>previous && y-previous<api.bedY(m)-api.bedY(m-1),'far layers should move more slowly')
    previous=y
  }
})

test('Only rare or better answers trigger the celebration after landing',()=>{
  for(const [name,gain] of [['山梨',50],['山形',100],['山口',200],['岡山',350],['和歌山',500],['',0]]){
    const {api,tick,get}=game(true)
    api.setPack(QUESTION_PACKS[0])
    get('input').value=name
    get(name?'#send':'#skip').onclick()
    assert.equal(api.phase,'fall')
    assert.equal(api.isQuiet(),false)
    if(gain){
      tick(470)
      const metres=parseInt(get('#metres').textContent,10)
      assert.ok(metres>0 && metres<gain)
      assert.equal(get('#reveal').hidden,true)
    }
    tick(2300)
    assert.equal(api.phase,'land')
    assert.equal(api.depth,gain)
    assert.equal(get('#reveal').hidden,true)
    tick(600)
    assert.equal(api.phase,'reveal')
    assert.equal(api.isQuiet(),gain<=100)
    assert.equal(api.sparkCount===0,gain<=100)
    assert.equal(get('#hud').hidden,gain>100)
    if(gain===50||gain===100)assert.equal(get('#gain').textContent,'↓ '+gain+' m')
  }
})

test('The cutaway follows the same sequence in portrait and landscape',()=>{
  for(const phone of [false,true]){
    const {api}=game(phone)
    assert.equal(api.batPaths.length,2)
    assert.ok(api.batPaths.every(([offset])=>Math.abs(offset)>.21))
    assert.deepEqual(Array.from([0,130,400,770,1070,1400,1800,2150,2280,2550,3199,3200,4000],api.zoneAt),
      ['草原の表土','埋もれたガラクタ','地下水脈','太古の海底','恐竜の化石層','水晶の岩窟',
       '紫水晶の晶洞','エメラルド鉱脈','灼熱の岩盤','マグマ溜まり','地殻の底','マントル','マントル'])
    for(let m=0;m<=4000;m+=50)api.crossSection(m*.003,m,.5,1)
    assert.equal(api.frightAt(0),0)
    assert.equal(api.frightAt(1050),1)
    assert.equal(api.frightAt(1300),0)
  }
})

test('A preview can reach the mantle and return without changing the score',()=>{
  const {api,get,tick}=game(true)
  get('#return').onclick()
  get('#tour').onclick()
  assert.equal(api.phase,'vista')
  get('#strata').value=4000
  get('#strata').oninput()
  for(let i=0;i<20;i++)tick(50)
  assert.equal(api.scanDepth,4000)
  assert.equal(get('#formation').textContent,'マントル')
  assert.equal(api.depth,0)
  get('#back').onclick()
  assert.equal(api.phase,'surface')
  get('#start').onclick();tick(1800)
  assert.equal(api.phase,'ask')
  assert.equal(api.depth,0)
})

test('A perfect run enters the mantle once and reaches 4,000 m',()=>{
  const {api,tick,get}=game()
  const pack=QUESTION_PACKS[0]
  api.setPack(pack)
  let arrivals=0
  for(const [i,q] of pack.entries()){
    const correct=q.answers.find(a=>quiz.evaluateAnswer(q,a.name).gain===500)
    assert.ok(correct)
    get('input').value=correct.name
    get('#send').onclick()
    tick(2300)
    assert.equal(api.phase,'land')
    if(!get('#arrival').hidden){
      arrivals++
      assert.equal(i,6)
      tick(1300);assert.equal(api.phase,'land')
    }
    tick(800);assert.equal(api.phase,'reveal')
    assert.equal(get('#arrival').hidden,true)
    tick(600);get('#next').onclick()
  }
  assert.equal(arrivals,1)
  assert.equal(api.phase,'end')
  assert.equal(api.depth,4000)
  assert.equal(get('#finish').textContent,'マントル到達')
})
