import test from 'node:test'
import assert from 'node:assert/strict'
import {REVISION,ShaderLib} from '../vendor/three/three.module.js'
import {patch} from '../src/effects/patch.js'
import {buildDrainage,buildSpeedEnvelope,createSuspension,rideAxle,stepSuspension,racingLine} from '../src/index.js'

test('flat equilibrium, lateral transfer and unloaded contact at 120 Hz',()=>{
 const setup={front:.5,cg:.5,wheelbase:2.7,track:1.6,mass:1500}
 const chassis={front:rideAxle(2.1,.7,.8,.2,.08,.08),rear:rideAxle(2.2,.75,.8,.2,.08,.07),transfer:.5,down:500}
 const input={gLong:0,gSide:0,grade:0,bank:0,verticalCurve:0,speed:0,airborne:false,twist:0}
 const state=createSuspension(setup)
 const run=(o,n=120)=>{for(let i=0;i<n;i++)stepSuspension(state,setup,chassis,{...input,...o},1/120)}
 run({})
 assert.deepEqual([...state.load],[.25,.25,.25,.25])
 assert.ok(Math.abs(state.heave)<1e-12)
 run({speed:25,gSide:8})
 assert.ok(Math.abs(state.load.reduce((a,b)=>a+b)-1)<1e-10)
 assert.ok(state.load[0]>state.load[1]&&state.load[2]>state.load[3])
 assert.ok(state.roll>0)
 run({airborne:true},1)
 assert.equal(state.normalG,0)
 assert.ok(state.load.every(load=>load===0))
})

test('speed envelope brakes before a bend and closes the lap seam',()=>{
 const track=Array.from({length:128},(_,i)=>({curve:i===0?.045:.002,grade:0}))
 const cap=buildSpeedEnvelope(track,5)
 assert.ok(cap[0]<17)
 assert.ok(cap[127]**2<=cap[0]**2+84.001)
 assert.ok(cap[126]>cap[127])
 assert.ok(cap[70]>cap[127])
})

test('drainage stays deterministic, finite and periodic at the finish line',()=>{
 const fn=(station,lat)=>[0,.08*Math.cos(station/13)+lat*.03,0]
 const a=buildDrainage(1000,8,fn),b=buildDrainage(1000,8,fn)
 assert.deepEqual(a.pixels,b.pixels)
 assert.ok(a.pixels.some(v=>v>0))
 assert.equal(a.sample(19,2),a.sample(1019,2))
 assert.equal(a.sample(-2,2),a.sample(998,2))
 assert.ok(a.sample(0,0)>=0&&a.sample(0,0)<=1)
})

test('wet and dry tyre marks cross the finish line at both texture levels',()=>{
 for(const mobile of [false,true]){
  const line=racingLine(mobile)
  const car={s:998,side:0,speed:42,wheelHalfTrack:.81}
  const f={raceEpoch:1,active:true,clock:0,grid:[car],weather:{wet:0},roadSpan:[16,1000]}
  line(f);car.s=7;f.clock=.23;line(f)
  const n=line.stats()
  assert.ok(n>10)
  car.s=20;f.clock=.46;f.weather.wet=1;line(f)
  const {data}=line.map.image
  assert.ok(data.some((v,i)=>i%4===1&&v>=200))
  const wetContacts=line.stats()
  assert.ok(wetContacts>n)
  car.s=40;f.clock=.69;line({...f,photo:[2,1]})
  assert.equal(line.stats(),wetContacts)
  f.raceEpoch++;line(f)
  assert.equal(line.stats(),0)
  assert.ok(!data.some(Boolean))
  line.map.dispose()
 }
})

test('Three r187 and exactly-one-token shader patch contract',()=>{
 assert.equal(REVISION,'187')
 for(const type of ['standard','physical','depth']){
  const token='#include <begin_vertex>',src=ShaderLib[type].vertexShader
  assert.equal(patch(src,token,token),src)
  assert.throws(()=>patch(src+token,token,'x'),/exactly one/)
  assert.throws(()=>patch(src.replace(token,''),token,'x'),/exactly one/)
 }
})

test('the example UI reacts to a sharper corner',async()=>{
 const {readFileSync}=await import('node:fs')
 const {runInNewContext}=await import('node:vm')
 const html=readFileSync(new URL('../examples/index.html',import.meta.url),'utf8')
 const match=html.match(/<script type="module">\nimport[^\n]+\n([\s\S]+?)<\/script>/)
 assert.ok(match)
 let onInput,curvePath
 const ui={
  '#curve':{value:'38',addEventListener:(event,fn)=>{assert.equal(event,'input');onInput=fn}},
  '#number':{},
  '#line':{setAttribute:(name,value)=>{assert.equal(name,'d');curvePath=value}},
  '#readout':{}
 }
 runInNewContext(match[1],{buildSpeedEnvelope,document:{querySelector:id=>ui[id]}})
 const before=Number(ui['#readout'].textContent.match(/First corner: (\d+)/)[1])
 const firstPath=curvePath
 ui['#curve'].value='60';onInput()
 const after=Number(ui['#readout'].textContent.match(/First corner: (\d+)/)[1])
 assert.ok(after<before)
 assert.notEqual(curvePath,firstPath)
})
