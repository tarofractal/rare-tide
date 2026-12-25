import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as quiz from '../src/quiz.js'
import {QUESTION_PACKS} from '../src/questions.js'

// Exercise the production scene loop with a manual clock, no GPU or audio.
const page = readFileSync(new URL('../src/index.html',import.meta.url),'utf8')
const source = page.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m,'')
function game(phone=false){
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
    ...quiz, document:{createElement:()=>({getContext:()=>ctx}),querySelector:get,addEventListener:noop},window:{addEventListener:noop,matchMedia:()=>({matches:phone})},
    performance:{now:()=>now},requestAnimationFrame:f=>{frame=f},Image:class{naturalWidth=971}
  }
  const api=runInNewContext(source+'\n;({grip, viewAt, farY, isQuiet, batPaths, sightings, frightAt, zoneAt, wildlife, get sparkCount(){return particles.length}, ask, get phase(){return phase},get depth(){return depth}, swingLimit,setPack(q){questions=q}})',sandbox)
  const tick=ms=>frame(now+=ms)
  get('#start').onclick()
  tick(500);tick(1300)
  assert.equal(api.phase,'ask')
  return {api,tick,get}
}

test('Eight rounds resolve only after movement, preserve depth on misses and allow scenic view',()=>{
  for(const pack of QUESTION_PACKS){
    const {api,tick,get}=game()
    api.setPack(pack)
    let sum=0
    for(const [i,q] of pack.entries()){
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
      tick(2100)
      assert.equal(api.phase,'land')
      assert.equal(api.depth,sum)
      const firstView=sum>=1600&&previous<1600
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
    get('#look').onclick();tick(30)
    assert.equal(api.phase,'vista')
    get('#back').onclick()
    assert.equal(api.phase,'end')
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

test('The distant city moves continuously through all 4,000 metres',()=>{
  const {api}=game()
  let previous=api.farY(0)
  for(let m=1;m<=4000;m++){
    const y=api.farY(m)
    assert.ok(y>previous && y-previous<.403,'the far layer moves more slowly than the galleries')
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
    tick(2100)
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

test('The meadow leads to a bare cave, bats, falls and a spider before the ruins',()=>{
  for(const phone of [false,true]){
    const {api}=game(phone)
    assert.equal(api.batPaths.length,3)
    assert.ok(api.batPaths.every(([offset])=>Math.abs(offset)>.21))
    assert.deepEqual(Array.from([0,350,600,850,1150,1600],api.zoneAt),
      ['草原の洞穴','コウモリの広間','地底の大瀑布','大蜘蛛の巣','崩れた参道','失われた帝都'])
    assert.deepEqual(Array.from(api.sightings.slice(0,4),pair=>pair[1]),['bat','spider','scorpion','serpent'])
    for(const [at,kind] of api.sightings){
      assert.equal(api.frightAt(at),kind==='spider'?1:0)
      for(const frame of [0,.39,1.62])api.wildlife(frame,at)
    }
    assert.equal(api.frightAt(0),0)
    assert.equal(api.frightAt(600),0)
    assert.ok(api.frightAt(700)>0&&api.frightAt(700)<api.frightAt(900))
    assert.ok(api.frightAt(1100)<api.frightAt(900))
  }
})
