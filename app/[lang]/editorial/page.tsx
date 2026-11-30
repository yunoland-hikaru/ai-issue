'use client';

import LegalPage from '@/components/LegalPage';
import LegalContent from '@/components/LegalContent';
import type { LegalBlock } from '@/lib/legalContent';
import { useLang } from '@/contexts/LangContext';
import type { Language } from '@/types';

const EDITORIAL: Record<Language, { title: string; blocks: LegalBlock[] }> = {
  ja: {
    title: '編集方針・運営体制',
    blocks: [
      { t: 'p', text: 'AI issue は、「AI issue 編集部」が運営・発行するAIニュースメディアです。編集部が編集方針と品質基準を定め、公開情報から事実を確認し、その事実をもとにAIを活用して記事を日本語・韓国語・英語で作成しています。制作のフローと基準を隠さず公開し、透明性を大切にしています。' },
      { t: 'h2', text: '情報源の選び方' },
      { t: 'p', text: '記事の事実は、独立系のAI専門メディアを中心とした公開情報から取得します。特定の一社に偏らないよう複数の情報源を用い、事実の引用・利用が許容される媒体を選んでいます。第三者の文章や画像をそのまま転載することはありません。' },
      { t: 'h2', text: '記事ができるまで' },
      { t: 'p', text: '一本の記事は、次の流れで作成しています。' },
      { t: 'ul', items: [
        '① トピック選定：独立系AIメディアなどの公開情報から、扱うニュースを選ぶ',
        '② 事実の抽出：原文から確認できる事実（企業名・製品名・数値・日付・発言など）だけを取り出す',
        '③ 記事化：AI issueの編集ガイドライン（中立・簡潔・やさしく／事実のみで推測や誇張は禁止／原文の文体・構成をなぞらない）に沿って、AIが日本語記事を新しく書き起こす',
        '④ 編集部の視点：本文とは別に、その出来事の意味や別の角度からの見方を短く添える',
        '⑤ 多言語化：AIで韓国語・英語に翻訳する（固有名詞や数値は原文の事実を保つ）',
        '⑥ 公開と点検：公開後も運営者が内容を確認し、誤りが見つかれば訂正する',
      ] },
      { t: 'h2', text: 'AIの活用について（開示）' },
      { t: 'p', text: '本メディアの記事は、編集部が確認した事実をもとにAIが作成しています。私たちはAIの利用を隠さず開示します。AIは事実の要約・再構成・翻訳に用い、事実そのもの（数値・固有名詞・発言）をAIに創作させることは禁止しています。ただしAIによる生成である以上、正確性・完全性・最新性を100%保証するものではありません。重要な判断の際は、一次情報を直接ご確認ください。' },
      { t: 'h2', text: '守っていること／しないこと' },
      { t: 'ul', items: [
        '原文で確認できない数値・固有名詞・発言を創作しない',
        '原文の文章や構成をそのままなぞらず、独立した著作物として書く',
        '誇張・扇動的な見出しや表現を避け、中立で控えめな書き方にする',
        '第三者の文章・画像を無断で転載しない（掲載画像は再配布可能なストック写真・自社生成画像・報道目的の企業ロゴのみ）',
      ] },
      { t: 'h2', text: '著作権' },
      { t: 'p', text: '当メディアの記事は、AI issueが事実をもとに独自に作成した著作物であり、著作権はAI issueに帰属します。無断転載・再配布およびAIの学習・活用を禁じます。' },
      { t: 'h2', text: '訂正・お問い合わせ' },
      { t: 'p', text: '誤りや訂正のご依頼があれば、お問い合わせページからご連絡ください。確認のうえ速やかに対応します。' },
      { t: 'ul', items: ['サービス名：AI issue', 'メールアドレス：contact@ai-issue.com'] },
    ],
  },
  ko: {
    title: '편집 방침 · 운영 체계',
    blocks: [
      { t: 'p', text: 'AI issue는 "AI issue 편집부"가 운영·발행하는 AI 뉴스 미디어입니다. 편집부가 편집 방침과 품질 기준을 정하고, 공개된 정보에서 사실을 확인한 뒤 그 사실을 바탕으로 AI를 활용해 한국어·일본어·영어 기사를 작성합니다. 제작 흐름과 기준을 숨기지 않고 공개하며 투명성을 중요하게 여깁니다.' },
      { t: 'h2', text: '정보원 선정 방식' },
      { t: 'p', text: '기사의 사실은 독립계 AI 전문 미디어를 중심으로 한 공개 정보에서 취득합니다. 특정 한 곳에 치우치지 않도록 여러 정보원을 사용하며, 사실의 인용·활용이 허용되는 매체를 선별합니다. 제3자의 문장이나 이미지를 그대로 전재하지 않습니다.' },
      { t: 'h2', text: '기사가 만들어지기까지' },
      { t: 'p', text: '기사 한 편은 다음 흐름으로 제작합니다.' },
      { t: 'ul', items: [
        '① 주제 선정: 독립계 AI 미디어 등 공개 정보에서 다룰 뉴스를 고른다',
        '② 사실 추출: 원문에서 확인 가능한 사실(기업명·제품명·수치·날짜·발언 등)만 뽑아낸다',
        '③ 기사화: AI issue 편집 가이드라인(중립·간결·쉽게 / 사실만, 추측·과장 금지 / 원문 문체·구성을 따라 쓰지 않음)에 따라 AI가 일본어 기사를 새로 작성한다',
        '④ 편집부의 시각: 본문과 별개로, 그 사안의 의미나 다른 각도의 관점을 짧게 덧붙인다',
        '⑤ 다국어화: AI로 한국어·영어로 번역한다(고유명사·수치는 원문 사실을 유지)',
        '⑥ 공개와 점검: 공개 후에도 운영자가 내용을 확인하고, 오류가 발견되면 정정한다',
      ] },
      { t: 'h2', text: 'AI 활용에 대하여 (고지)' },
      { t: 'p', text: '본 매체의 기사는 편집부가 확인한 사실을 바탕으로 AI가 작성합니다. 우리는 AI 사용을 숨기지 않고 고지합니다. AI는 사실의 요약·재구성·번역에 사용하며, 사실 그 자체(수치·고유명사·발언)를 AI가 창작하는 것은 금지합니다. 다만 AI에 의한 생성인 이상 정확성·완전성·최신성을 100% 보장하지는 않습니다. 중요한 판단에는 1차 정보를 직접 확인해 주세요.' },
      { t: 'h2', text: '지키는 것 / 하지 않는 것' },
      { t: 'ul', items: [
        '원문에서 확인되지 않는 수치·고유명사·발언을 창작하지 않는다',
        '원문의 문장이나 구성을 그대로 따라 쓰지 않고, 독립된 저작물로 작성한다',
        '과장·선동적인 제목이나 표현을 피하고 중립적이고 절제된 문체를 쓴다',
        '제3자의 문장·이미지를 무단 전재하지 않는다(게재 이미지는 재배포 가능한 스톡 사진·자체 생성 이미지·보도 목적의 기업 로고만 사용)',
      ] },
      { t: 'h2', text: '저작권' },
      { t: 'p', text: '본 매체의 기사는 AI issue가 사실을 바탕으로 독자적으로 작성한 저작물이며, 저작권은 AI issue에 귀속됩니다. 무단 전재·재배포 및 AI 학습·활용을 금합니다.' },
      { t: 'h2', text: '정정 및 문의' },
      { t: 'p', text: '오류나 정정 요청이 있으면 문의 페이지를 통해 알려주세요. 확인 후 신속히 수정합니다.' },
      { t: 'ul', items: ['서비스명: AI issue', '이메일: contact@ai-issue.com'] },
    ],
  },
  en: {
    title: 'Editorial Policy & How We Operate',
    blocks: [
      { t: 'p', text: 'AI issue is an AI news outlet operated and published by the "AI issue" editorial team. The team sets the editorial policy and quality standards, verifies facts from public information, and uses those facts to produce articles in Japanese, Korean, and English with the help of AI. We keep our process and standards open, and we value transparency.' },
      { t: 'h2', text: 'How We Select Sources' },
      { t: 'p', text: 'The facts in our articles come from public information, primarily from independent AI-focused media. We draw on multiple sources to avoid relying on any single outlet, and we choose outlets whose facts may reasonably be cited and reused. We never republish a third party’s text or images as-is.' },
      { t: 'h2', text: 'How an Article Is Made' },
      { t: 'p', text: 'Each article is produced through the following steps.' },
      { t: 'ul', items: [
        '① Topic selection: choose a news item from public information such as independent AI media',
        '② Fact extraction: pull out only the verifiable facts from the source (company and product names, figures, dates, quotes)',
        '③ Writing: AI drafts a new article following the AI issue editorial guidelines (neutral, concise, easy to read; facts only, no speculation or exaggeration; never tracing the source’s wording or structure)',
        '④ Editor’s Take: separately from the body, we add a short note on the significance or a different angle',
        '⑤ Localization: AI translates into Korean and English, preserving the facts of proper nouns and figures',
        '⑥ Publishing and review: after publishing, the operator reviews the content and corrects any errors found',
      ] },
      { t: 'h2', text: 'On Our Use of AI (Disclosure)' },
      { t: 'p', text: 'Our articles are produced by AI based on facts verified by the editorial team. We disclose our use of AI openly. AI is used to summarize, restructure, and translate facts; it is not permitted to invent the facts themselves (figures, proper nouns, or quotes). That said, because the content is AI-generated, we do not guarantee 100% accuracy, completeness, or timeliness. For important decisions, please verify with primary sources directly.' },
      { t: 'h2', text: 'What We Do and Don’t Do' },
      { t: 'ul', items: [
        'We do not invent figures, proper nouns, or quotes that cannot be verified in the source',
        'We do not trace the source’s wording or structure; we write an independent work',
        'We avoid exaggerated or sensational headlines and wording, keeping a neutral, measured tone',
        'We do not republish third-party text or images without permission (images shown are only redistributable stock photos, our own generated images, or company logos used for news purposes)',
      ] },
      { t: 'h2', text: 'Copyright' },
      { t: 'p', text: 'Articles on this site are original works independently created by AI issue based on factual reporting, and the copyright belongs to AI issue. Unauthorized reproduction, redistribution, or use for AI training is prohibited.' },
      { t: 'h2', text: 'Corrections & Contact' },
      { t: 'p', text: 'If you find an error or would like to request a correction, please reach us through the contact page. We will review and address it promptly.' },
      { t: 'ul', items: ['Service: AI issue', 'Email: contact@ai-issue.com'] },
    ],
  },
};

export default function EditorialPage() {
  const { lang } = useLang();
  const doc = EDITORIAL[lang];
  return (
    <LegalPage title={doc.title}>
      <LegalContent blocks={doc.blocks} />
    </LegalPage>
  );
}
