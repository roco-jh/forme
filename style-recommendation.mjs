const garmentTypes = ['tee', 'shirt', 'sweater', 'pants', 'coat', 'jacket', 'dress', 'skirt', 'shoes', 'hat', 'gloves', 'bag'];
// Specific combinations precede their component words (니트 가디건, 셔츠 원피스).
const itemTypes = [
  ['bag', /가방|핸드백|토트\s*백|숄더\s*백|크로스\s*백|메신저\s*백|에코\s*백|쇼퍼\s*백|버킷\s*백|호보\s*백|미니\s*백|백팩|클러치|(?:^|\s)백(?=$|\s)|\b(?:bag|handbag|backpack|tote|clutch)\b/i],
  ['shoes', /부츠(?!\s*컷)|앵클부츠|첼시\s*부츠|\bboots?\b/i, 'boots'],
  ['shoes', /샌들|슬리퍼|\b(?:sandals?|slippers?)\b/i, 'sandals'],
  ['shoes', /펌프스|하이힐|\b(?:pumps?|heels?)\b/i, 'heels'],
  ['shoes', /발레리나|메리\s*제인|플랫(?!폼)|\bflats?\b/i, 'flats'],
  ['shoes', /로퍼|구두|더비\s*슈즈|\b(?:loafers?|oxfords?)\b/i, 'loafers'],
  ['shoes', /스니커즈|운동화|러닝화|캔버스화|코트화|신발|슈즈|\b(?:sneakers?|trainers?|shoes?)\b/i],
  ['hat', /비니|\bbeanie\b/i, 'beanie'],
  ['hat', /모자|볼캡|버킷햇|베레모|\b(?:cap|hat|beret)\b/i],
  ['gloves', /장갑|\bgloves?\b/i],
  ['dress', /원피스|드레스(?!\s*셔츠)|\b(?:one-piece|dress(?!\s+shirt))\b/i],
  ['pants', /반바지|쇼츠|숏\s*팬츠|\bshorts\b/i, 'shorts'],
  ['pants', /바지|팬츠|슬랙스|레깅스|\b(?:pants|trousers|jeans|slacks|leggings)\b/i],
  ['skirt', /스커트|치마|\bskirts?\b/i],
  ['coat', /코트(?!화)|트렌치|\b(?:overcoat|coat|trench)\b/i],
  ['jacket', /패딩|다운\s*재킷|다운\s*자켓|\bpuffer\b/i, 'puffer'],
  ['jacket', /재킷|자켓|블레이저|가디건|카디건|점퍼|바람막이|\b(?:jackets?|cardigans?|blazers?)\b/i],
  ['jacket', /조끼|베스트|\bvest\b/i, 'vest'],
  ['tee', /티\s*셔츠|티셔츠|민소매|탱크\s*탑|(?:^|\s)(?:반팔|긴팔|크롭)\s*티(?=$|\s)|\b(?:t[\s-]?shirts?|tee|tank top)\b/i],
  ['sweater', /니트|스웨터|맨투맨|후드티|풀오버|\b(?:sweaters?|hoodies?|knitwear|sweatshirts?)\b/i],
  ['shirt', /셔츠|남방|블라우스|\b(?:shirts?|blouses?)\b/i],
];
const string = {type: 'string'};
const object = properties => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
const schema = object({
  intro: string,
  audience: {type: 'string', enum: ['women', 'men', 'neutral']},
  outfits: {type: 'array', maxItems: 2, items: object({
    title: string,
    reason: string,
    items: {type: 'array', minItems: 3, maxItems: 4, items: object({
      type: {type: 'string', enum: garmentTypes}, name: string, color: string,
    })},
  })},
});
const instructions = `당신은 FORME의 한국어 패션 스타일리스트입니다.
가이드 목록 없이 요청을 읽고 각 인물 또는 분위기에 맞는 구체적인 코디를 2가지 제안하세요.
각 코디는 아이템 3개와 짧은 조합 이유를 포함하세요. 아이템 이름에는 색상, 종류, 구체적인 핏이나 디테일을 넣고 color는 #RRGGBB로 쓰세요. 소개와 조합 이유는 각각 한 문장으로 간결하게 쓰세요.
아이템의 type은 이름에 적힌 실제 품목과 일치시켜 주세요. 가방, 토트백, 숄더백, 백팩에는 bag을 사용하세요.
공인의 알려진 스타일에서 영감을 얻되 특정 제품을 실제로 착용했거나 판매 중이라고 단정하지 마세요.
요청한 여성복·남성복·중성 스타일이 우선입니다. 명시하지 않았다면 잘 알려진 공인의 경우 해당 의류 범위를 기본으로 하세요.
사용자가 품목을 따로 요청하지 않으면 남성복 코디는 셔츠·니트·티셔츠·재킷, 팬츠, 신발을 조합하세요. 치마·원피스·블라우스는 남성복 요청에 기본으로 넣지 마세요.
상품을 검색할 때 쓰는 자연스러운 한국어로 이름을 쓰세요. 의류에 '톤업' 같은 화장품 표현을 쓰지 마세요. 계절과 상황을 각 코디에 반영하고, 사용자가 피하라고 한 품목은 추천에서 제외하세요.
알 수 없는 인물의 성별과 분위기는 이름만으로 지어내지 말고 사용자에게 원하는 의류 범위와 분위기를 물으세요. 그 경우 outfits는 빈 배열로 반환하세요.
이전 대화의 인물, 계절, 예산과 의류 범위는 사용자가 수정할 때까지 고려하세요. 가격과 링크는 만들지 마세요.`;

const reply = (data, status = 200) => Response.json(data, {status, headers: {'Cache-Control': 'no-store'}});

export async function recommendStyle(request, apiKey, fetchResponse = fetch, localModel = '') {
  if (request.method !== 'POST') return reply({error: '지원하지 않는 요청입니다.'}, 405);
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply({error: '스타일 추천 화면에서 다시 시도해 주세요.'}, 403);
  if (!apiKey && !localModel) return reply({error: 'AI 추천 연결이 아직 준비되지 않았어요.'}, 503);
  let input;
  try { input = await request.json(); }
  catch { return reply({error: '추천 요청을 읽지 못했어요.'}, 400); }
  const messages = input?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 7 ||
      !messages.every(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string' && m.content.trim() && m.content.length <= 800) ||
      messages.at(-1).role !== 'user') return reply({error: '800자 이내로 스타일을 입력해 주세요.'}, 400);

  try {
    const response = localModel ? await fetchResponse('http://127.0.0.1:11434/api/chat', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        model: localModel,
        stream: false,
        think: false,
        keep_alive: '30m',
        format: schema,
        messages: [{role: 'system', content: instructions}, ...messages],
        options: {temperature: 0.2, num_ctx: 4096, num_predict: 1400},
      }),
      signal: AbortSignal.timeout(90000),
    }) : await fetchResponse('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        model: 'gpt-5.4-mini', store: false, reasoning: {effort: 'none'}, max_output_tokens: 1800,
        instructions, input: messages,
        text: {format: {type: 'json_schema', name: 'forme_outfits', strict: true, schema}},
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) {
      if (localModel) return reply({error: '로컬 AI 모델을 시작하지 못했어요. Ollama와 설치된 모델을 확인해 주세요.'}, 503);
      const error = await response.json().catch(() => ({}));
      if (error.error?.code === 'credit_balance_exhausted') return reply({error: 'OpenAI API 프로젝트의 크레딧이 소진됐어요. 잔액을 추가한 뒤 다시 시도해 주세요.'}, 503);
      if (error.error?.code === 'insufficient_quota' || error.error?.type === 'insufficient_quota') return reply({error: 'OpenAI API 프로젝트의 크레딧 또는 사용 한도를 확인해 주세요.'}, 503);
      if (response.status === 401) return reply({error: 'OpenAI API 키가 만료됐거나 연결을 확인해야 해요.'}, 503);
      if (response.status === 429) return reply({error: '추천 요청이 몰렸어요. 잠시 후 다시 시도해 주세요.'}, 503);
      return reply({error: 'AI 추천을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'}, 502);
    }
    const result = await response.json();
    const content = localModel ? result.message?.content : result.output?.flatMap(item => item.content || []).find(item => item.type === 'output_text')?.text;
    const complete = localModel ? result.done && result.done_reason !== 'length' : result.status === 'completed';
    if (!complete || !content) return reply({error: '추천을 완성하지 못했어요. 원하는 분위기를 조금 더 구체적으로 알려주세요.'}, 502);
    const data = JSON.parse(content);
    if (![0, 2].includes(data.outfits?.length) || data.outfits.some(outfit => ![3, 4].includes(outfit.items?.length))) {
      return reply({error: '코디 구성을 완성하지 못했어요. 한 번 더 요청해 주세요.'}, 502);
    }
    const audience = {women: '여성 ', men: '남성 ', neutral: '유니섹스 '}[data.audience];
    const outfits = data.outfits.map(outfit => ({
      title: outfit.title,
      reason: outfit.reason,
      items: outfit.items.map(item => {
        const match = itemTypes.find(([, pattern]) => pattern.test(item.name));
        return {
          ...item,
          type: match?.[0] || item.type,
          iconSubtype: match?.[2],
          color: /^#[\da-f]{6}$/i.test(item.color) ? item.color : '#929691',
          query: audience + item.name,
        };
      }),
    }));
    return reply({intro: data.intro, outfits, note: outfits.length ? '추천 아이템은 스타일 참고용이에요. 판매 여부와 가격은 쇼핑몰에서 확인해 주세요.' : ''});
  } catch (error) {
    if (error.name === 'TimeoutError') return reply({error: '추천을 만드는 데 시간이 오래 걸렸어요. 한 번 더 요청해 주세요.'}, 504);
    return reply({error: localModel ? '로컬 AI에 연결하지 못했어요. Ollama가 실행 중인지 확인해 주세요.' : 'AI 추천 연결에 실패했어요. 잠시 후 다시 시도해 주세요.'}, 502);
  }
}
