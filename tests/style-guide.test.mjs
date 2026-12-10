import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {recommendStyle} from '../style-recommendation.mjs';

const origin = 'http://127.0.0.1:4204';
const slots = [
  {type:'sweater', name:'핑크 리본 니트', color:'#d9b0b9'},
  {type:'skirt', name:'아이보리 플리츠 스커트', color:'#e4dfcf'},
  {type:'shoes', name:'블랙 메리제인', color:'#252727'},
];
const request = (messages, source = origin) => new Request(origin + '/api/style-recommendation', {
  method:'POST', headers:{Origin:source,'Content-Type':'application/json'},
  body:JSON.stringify({messages}),
});
const messages = [{role:'user',content:'장원영 분위기에 어울리는 여성복 추천해줘'}];
const response = value => Response.json({
  status:'completed', output:[{content:[{type:'output_text',text:JSON.stringify(value)}]}],
});

test('FORMe sends free-form styling requests and keeps womenswear qualifiers in search links', async () => {
  const result = await recommendStyle(request(messages), 'test-key', async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const body=JSON.parse(options.body);
    assert.deepEqual(body.input,messages);
    assert.equal(body.store,false);
    assert.equal(body.text.format.strict,true);
    return response({intro:'장원영 분위기의 여성복 코디예요.',audience:'women',
      outfits:[
        {title:'로맨틱 프레피',reason:'리본과 플리츠를 조합했어요.',items:slots},
        {title:'발레코어',reason:'니트와 메리제인을 맞췄어요.',items:slots},
      ]});
  });
  assert.equal(result.status,200);
  const data=await result.json();
  assert(data.intro.includes('장원영'));
  assert(data.outfits[0].items.every(item=>item.query.startsWith('여성 ')));
});

test('the endpoint handles clarification, input errors, connection status and exhausted API credit', async () => {
  const invokeNever=()=>assert.fail('Unexpected upstream API call');
  assert.equal((await recommendStyle(request(messages,'http://other.example'), 'test-key', invokeNever)).status,403);
  assert.equal((await recommendStyle(request(messages), '', invokeNever)).status,503);
  assert.equal((await recommendStyle(request([{role:'user',content:'x'.repeat(801)}]), 'test-key', invokeNever)).status,400);
  const clarification=await recommendStyle(request(messages), 'test-key', async()=>response({
    intro:'원하는 의류 범위와 분위기를 알려주세요.',audience:'neutral',outfits:[],
  }));
  assert.deepEqual((await clarification.json()).outfits,[]);
  const quota=await recommendStyle(request(messages), 'test-key', async()=>Response.json({
    error:{code:'credit_balance_exhausted',type:'insufficient_quota'},
  },{status:429}));
  assert.match((await quota.json()).error,/크레딧/);
});

test('Ollama handles recommendations via loopback without an API key', async () => {
  let calls=0;
  const result=await recommendStyle(request(messages), undefined, async (url, options)=>{
    calls++;
    assert.equal(url,'http://127.0.0.1:11434/api/chat');
    assert(!new Headers(options.headers).has('Authorization'));
    const body=JSON.parse(options.body);
    assert.equal(body.model,'qwen3:4b-instruct');
    assert.deepEqual(body.messages.slice(1),messages);
    const outfit={title:'로맨틱 프레피',reason:'리본과 플리츠를 조합했어요.',items:slots};
    return Response.json({done:true,done_reason:'stop',message:{content:JSON.stringify({
      intro:'장원영 분위기의 여성복 코디예요.',audience:'women',outfits:[outfit,outfit],
    })}});
  },'qwen3:4b-instruct');
  assert.equal(calls,1);
  assert.equal(result.status,200);
  const data=await result.json();
  assert.equal(data.outfits[0].items[0].query,'여성 핑크 리본 니트');
});

test('a bag mislabeled as a shirt gets a bag icon and keeps its search term', async () => {
  const item={type:'shirt',name:'네이비 토트 가방',color:'#26354b'};
  const outfit={title:'출근 코디',reason:'네이비로 맞췄어요.',items:[slots[0],slots[1],item]};
  const result=await recommendStyle(request(messages), 'test-key', async()=>response({
    intro:'출근복을 골랐어요.',audience:'women',outfits:[outfit,outfit],
  }));
  const data=await result.json();
  const bag=data.outfits[0].items[2];
  assert.equal(bag.type,'bag');
  assert.equal(bag.query,'여성 네이비 토트 가방');
  const context={};
  runInNewContext(await readFile(new URL('../web/discovery-icons.js',import.meta.url),'utf8'),context);
  const render=context.DiscoveryIcons.render;
  assert.match(render(bag),/M35 40V31/);
  assert.doesNotMatch(render(bag),/M35 22Q28/);
});

test('visible garment names resolve incorrectly labeled clothing and footwear icons', async () => {
  const context={};
  runInNewContext(await readFile(new URL('../web/discovery-icons.js',import.meta.url),'utf8'),context);
  const render=context.DiscoveryIcons.render;
  const examples=[
    ['크림 스니커즈','shoes',undefined,'M15 58'],
    ['브라운 페니 로퍼','shoes','loafers','M19 53'],
    ['블랙 첼시 부츠','shoes','boots','M27 20'],
    ['아이보리 리본 플랫','shoes','flats','M18 54'],
    ['화이트 스트랩 샌들','shoes','sandals','M17 67'],
    ['블랙 하이힐','shoes','heels','M19 38'],
    ['그레이 부츠컷 슬랙스','pants',undefined,'M30 20'],
    ['베이지 린넨 반바지','pants','shorts','M29 26'],
    ['오프화이트 티셔츠','tee',undefined,'M32 24'],
    ['네이비 니트 가디건','jacket',undefined,'M35 22L43'],
    ['브라운 니트 베스트','jacket','vest','M34 22'],
    ['아이보리 셔츠 원피스','dress',undefined,'M31 23'],
    ['화이트 드레스 셔츠','shirt',undefined,'M35 22Q28'],
    ['플리츠 미디 스커트','skirt',undefined,'M34 23'],
    ['네이비 울 코트','coat',undefined,'M37 20'],
    ['회색 울 비니','hat','beanie','M26 66'],
    ['아이보리 니트 장갑','gloves',undefined,'M28 80'],
  ];
  for(let offset=0;offset<examples.length;offset+=3){
    const batch=examples.slice(offset,offset+3);
    const scenario=[...batch,...examples].slice(0,3);
    const outfit={title:'아이콘 비교',reason:'품목별로 비교합니다.',items:scenario.map(([name,type])=>({
      name,type:type==='shirt'?'bag':'shirt',color:'#26354b',
    }))};
    const result=await recommendStyle(request(messages), 'test-key', async()=>response({
      intro:'아이콘 판정',audience:'women',outfits:[outfit,outfit],
    }));
    const data=await result.json();
    for(const [index,[name,type,subtype,path]] of batch.entries()){
      const item=data.outfits[0].items[index];
      assert.equal(item.type,type,name);
      assert.equal(item.iconSubtype,subtype,name);
      assert.equal(item.query,'여성 '+name);
      assert(render({...item,subtype:item.iconSubtype}).includes(path),name);
    }
  }
});

test('the style page loads the live UI and keeps the key on the server', async () => {
  const html=await readFile(new URL('../web/today.html',import.meta.url),'utf8');
  const ui=await readFile(new URL('../web/style-guide-ui.js',import.meta.url),'utf8');
  assert(html.includes('/style-guide-ui.js'));
  assert(!html.includes('/style-guide.js'));
  assert(!html.includes('type="file"'));
  assert(ui.includes("fetch('/api/style-recommendation'"));
  assert(!/api\.openai\.com|OPENAI_API_KEY/.test(ui+html));
});
