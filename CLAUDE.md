@AGENTS.md

# AI issue — プロジェクト概要

AI関連ニュース/新着ツールを自動収集し、記者スタイルの日本語記事に変換して提供するメディアプラットフォーム。要件定義書: `C:\work\ai-issue要件定義書.txt`（リポジトリ外）。

## 技術スタック（実装ベース）

- フロント: Next.js 16 (App Router, Turbopack) + Tailwind CSS v4 + TypeScript
- DB: Supabase (PostgreSQL) / 画像: Supabase Storage `article-images` バケット（Public）
- 記事生成: Anthropic Claude `claude-sonnet-4-6`
- 翻訳(ko/en): Anthropic Claude `claude-haiku-4-5-20251001`
- 記事画像: ① Pexels無料ストック → ② OpenAI `gpt-image-1` フォールバック（ハイブリッド）
- 企業ロゴ: logo.dev（`LOGODEV_TOKEN`あり）→ DuckDuckGoアイコン（フォールバック）
- RSS: rss-parser / 自動化: GitHub Actions（newsroom方式: 1日12スロット・2時間毎/24時間、各85%確率で1本 → 約10本/日。米国の昼=JST深夜もカバー）
- フォント: `next/font/google`（Noto Sans JP/KR をセルフホスト）

## 記事生成フロー（`app/api/collect/route.ts`）

`POST /api/collect?source=0..3&limit=1..10`
1. `fetchRssFeed`（lib/rss.ts、各ソース最大10件）
2. `generateArticle`（lib/claude.ts）→ title_ja / content_ja / summary_ja / editor_take_ja（記事末尾の「AI issue編集部の視点」＝記者の独自解説2〜3文） / image_keywords / image_prompt / company_domain / video_url / category / hashtags_ja（重要キーワードのハッシュタグ5〜7個、#なし配列）
3. **ja記事を即 insert**（画像・翻訳より前。created_at = 生成時刻、ロゴ=`logoUrlForDomain`、image_url=null、ko/en=null）。以降が遅延/失敗しても記事は残り、Sonnet生成を無駄にしない。
4. 画像（best-effort、insert後の UPDATE。著作権クリーン、RSS元画像は使わない）:
   - `searchStockImage`（lib/stock.ts、Pexels、image_keywordsで検索）→ 当たればその写真
   - 無ければ `generateImage`（lib/openai.ts、gpt-image-1、image_prompt）
   - Supabase Storage へ保存 → image_url を UPDATE（失敗しても記事は残る＝migrate-imagesが補完）

**翻訳(ko/en)は collect では行わない**。Vercel Hobby の 60秒制限に収めるため、`generateArticle`(Sonnet ~35s)＋`translateArticle`(Haiku ~25s)の直列で 60秒超過→504になっていた問題への対処。ko/en は後追いの `migrate-translations` が埋める。**collect.yml では collect の直後に同 run で `migrate-translations?limit=2` を呼ぶ**ので、新規記事(jaのみ)も最新順スキャンで最優先に拾われ数十秒で ko/en が付く（恒久的な ja-on-ko は発生しない）。画像の保険として `migrate-images?limit=1` も同 run で呼ぶ。

X(Twitter)自動ポスト: 当初は公式API直投稿(`lib/x.ts`)を実装したが、2026年にX APIが従量課金化し無料投稿が402(CreditsDepleted)で不可に→撤去。代替として **英語RSSフィード `app/feed.xml/route.ts`** を提供し、外部の無料「RSS→X」サービス(dlvr.it等)に連携する方式に変更。フィードは英語(title_en/summary_en、/en/newsリンク)、最新30件、CDATA、画像はenclosure。

既存記事の補完: `POST /api/migrate-content`（content_ja=null を同パイプラインで埋める）。
既存ロゴの一括移行: `POST /api/migrate-logos`（保存済みDDG URL→logo.devに再構築、一回限りの管理用）。
画像の後追い補完: `POST /api/migrate-images?limit=1..10`（image_url=nullの記事に Pexels→AI で画像だけ保存。Storage upload失敗時の取りこぼし救済用。アップロードは2回リトライ）。
ハッシュタグの後追い生成: `POST /api/migrate-hashtags?limit=1..20`（hashtags_ja=nullの記事に `generateHashtags`(haiku)で ja/ko/en ハッシュタグだけ保存）。
編集部の視点の後追い生成: `POST /api/migrate-editor-take?limit=1..20`（editor_take_ja=nullの既存記事に `generateEditorTake`(haiku)で「AI issue編集部の視点」ja/ko/en を一括生成・保存。本文/翻訳/画像は変更しない。AdSense対策で過去記事にも独自解説を付与する用途）。
翻訳漏れの後追い修正: `POST /api/migrate-translations?limit=1..20`（ko/en訳に日本語の文字＝かな・漢字が残った記事＝`hasJpResidue`で検出を、ja原文から再翻訳して上書き。直近200件を走査し対象をlimit件まで。本文ja・画像等は変更しない。haikuの訳し漏れで韓国語に「研究/開発」等が残りモバイルで横スクロールした事象の救済用）。

## UI 配置

- ロゴ（`components/Logo.tsx`）: グラデーションバッジ（モノグラム "Ai"）+ 太いワードマーク「AI issue」（"issue"はアクセント#7F77DD）。Navbar・記事詳細ヘッダー共通。
- ヘッダー（`components/Navbar.tsx`）: ホームも記事詳細も**同一のNavbar**を使う。最上部の`TopDateBar`(sticky top-0)＋Navbar(sticky top-8)でスクロール時も両方固定（積み重ね）。モバイルもハンバーガー廃止で 検索/テーマ/言語/ログイン/ニュースレター を常時インライン表示。検索はデスクトップ=インラインSearchBox、モバイル=アイコン→SearchOverlay。
- ティッカー（`components/TickerBanner.tsx`）: 「LIVE」ラベルは廃止。見出しが流れるだけ。
- サイドバー（`components/Sidebar.tsx`）: ①ニュースレター（最上部）→ ②MOST POPULAR の2枚のみ。旧「今日の新着AIツール」「話題のキーワード」は廃止（dummyTools/dummyKeywords不使用に）。
- MOST POPULAR（`components/MostPopular.tsx`）: views降順の最大10件。1〜3位はアクセント#7F77DD塗りバッジ、4〜10位はグレー番号。`/api/articles?sort=popular&limit=10`。
- ホーム（`app/[lang]/page.tsx`）: **サーバーコンポーネント**（ISR `revalidate=3600`＝コスト対策。ただし新着は下記の**オンデマンド再検証**で即反映されるので時間ベースは1時間=安全網で十分）で最新50+人気10をSupabaseから取得→`HomeView.tsx`(client)に渡す（初期HTMLに記事を含めSEO対応。HomeViewはinitialのみ使用＝クライアント追加fetchなし）。最新生成記事が大きいヒーロー + 残りはリスト。記事0件なら「ただいま準備中です」空状態（ダミー記事は出さない）。タブ切替は取得済み記事のクライアント絞り込み。
  - **オンデマンド再検証**: 時間ベースISRだけだと新着が最大revalidate秒・ロケール別にバラついて反映され「F5で出ない/言語切替で出たり消えたり/タブ開き直すと出る」現象になる（`/ja` `/ko` `/en`は別々のISRキャッシュ）。対策として `collect`(insert後=3ロケール)・`migrate-translations`(ko/en埋めた後=ko/enのみ)・`migrate-images`(画像埋めた後=3ロケール)が `revalidatePath('/ja'|'/ko'|'/en')` でホームを即無効化する。これにより時間ベースの revalidate を長く（3600秒）でき、ISR Writes を抑えつつ新着は即反映できる。
  - **ISR Writes 無料枠（重要・運用）**: Vercel無料枠は **ISR Writes 20万/月**。超えると**プロジェクトが自動pause**（2026-06 と 2026-07 に到達警告メール）。月初リセット。今後さらに低revalidate値を増やさないこと。
    - **2026-07 の再発と真因**: 3600秒に緩和済みでも 7月上旬に再び100%到達（9日で ISR Writes 70K/20万）。cron-job.org は正常(2h毎)、記事詳細はSSRで無関係。Observability(プロジェクト→ISR)で計測した結果、**write は home `/en` `/ja` `/ko` のみ**が発生源で、**回数は少ない(≈時間当たり3ロケール)のに home 1回の再生成 ≈ 125 write units** と極端に重い（Next16のセグメントキャッシュ構成。`.segments/_tree.segment` 参照）。つまり「時間ベースの hourly 再生成 × 3ロケール」だけで月約15万 units を消費していた。
    - **恒久対策**: home `revalidate` を **3600→86400（24時間）** に延長（`app/[lang]/page.tsx`）、sitemap も 3600→21600。新着の即時反映はオンデマンド再検証(`revalidatePath`)が担うので、時間ベースは安全網として長くしてよい。これで時間ベース write がほぼ消え、月使用量が20万を大きく下回る。**home の revalidate をこれ以上短くしないこと。**
- ホームのカード（HeroCard/NewsCard）: カテゴリタグは出さない。タイトルが主役、企業ロゴ+社名は時刻の隣にバイライン表示（例: Anthropic · 23分前）。
- フッター（`components/Footer.tsx`、layoutで全ページ共通）: 常時ダーク(#0f0f1a)。ロゴ(tone="onDark")+タグライン、ナビ(ホーム/ニュースレター)・インフォ(お問い合わせ/プライバシー/利用規約)リンク、コピーライト、トップへ戻るボタン。`/privacy`・`/terms`は準備中プレースホルダ(`components/ComingSoon.tsx`)。
- お問い合わせ（`/contact` → `POST /api/contact`）: 名前・メール・本文。contactsに保存(ベスト)＋Resendで`CONTACT_TO`へ転送(Reply-To=問い合わせ者)。管理者アドレスはenvのみで非公開。
- サービス紹介（`/about` → `app/[lang]/about/page.tsx`）: ja/ko/en。LegalPage+LegalContentで描画（内容は同ファイル内）。フッターにリンク。
- SEO/AdSense: `app/robots.ts`（/robots.txt, sitemap参照）, `app/sitemap.ts`（**ロケール別URL（/ja /ko /en）×（静的ルート+articles）＋各エントリに hreflang alternates**、revalidate 1h）, `app/[lang]/layout.tsx`に metadataBase/OpenGraph（既定値）。各ページは`generateMetadata`で canonical/hreflang/OG を個別出力。AdSenseローダーは**生<script>をheadに**（next/scriptはpreloadのみでcrawler検出不可だった）。
- 記事詳細（`app/[lang]/news/[id]/page.tsx`）: **サーバーコンポーネント**。`generateMetadata`で記事別 title/description（summary活用）/canonical/hreflang/OpenGraph（image_url, type=article）/Twitterカード（画像ありで`summary_large_image`）を出力 + `NewsArticle`のJSON-LD(`<script type=application/ld+json>`)を描画。UI/インタラクション（言語切替・閲覧数+1・関連記事取得）は`ArticleView.tsx`(client)に分離。開くと`/api/view`で閲覧数+1。上部にヒーロー画像（image_url）、メタ行に [カテゴリ][ロゴ+社名バッジ][時刻]、本文はそのまま流す。本文の直後に**「AI issue編集部の視点」ブロック**（`<aside>`、アクセント枠、editor_take_ja/ko/en）を表示（editor_takeがある記事のみ）。**関連記事は同カテゴリの実記事のみ（無ければセクション非表示。ダミーは出さない）**。

## 重要な実装判断・注意点（ハマりどころ）

- 記事は**原文の事実(ファクト)だけ抽出→AI issue独自文体で新規作成した独立著作物**（原文の文体・構成をなぞらない=著作権配慮）。文体は**中立・簡潔・逆ピラミッド・過張/推測表現禁止**＋**「やさしく・読みやすく」最優先**（仕様書/論文調にせず専門用語・数値の意味を噛み砕いて説明。接続詞で文を自然につなぎ細切れにしない、1文40〜60字、本文6〜7段落1400〜2000字）（`lib/claude.ts`のsystemプロンプトに「AI issue 文体ガイドライン」を内蔵。原本は `C:\work\ai-issue-style-guide.md`、リポ外）。タイトルは20〜25字目安・必ず30字以内。事実/数値/引用は捏造禁止。max_tokens 生成7168/翻訳12000。
  - **本文は単なる事実要約で終わらせず「背景・文脈」＋「意味づけ（なぜ重要か）」を必須化**（構成: 結論→背景・文脈→詳細→意味づけ）。AdSense「low value/scaled content」対策＝記事ごとの独自価値を高めるため。ただし具体的な数値・固有名詞・発言は原文で確認できたものだけ（背景/意味づけはAI分野の一般前提と事実から導ける範囲・控えめな表現に限定、未確認の数値・予測値は作らない）。
  - **編集部の視点（editor_take）**: 本文とは別に「AI issue編集部の視点」を2〜3文で生成し、記事末尾に視覚的に区別したブロック(`ArticleView.tsx`の`<aside>`、アクセント枠)で表示する。記者の独自解説（なぜ今重要か／次に何へ注目すべきか）を添えて記事ごとの独自価値・E-E-A-T を高める（AdSense「価値の低いコンテンツ」判定への対処）。事実から導ける範囲に限定し未確認の数値・予測値は作らない点は本文と同じ。ja=Sonnet(generateArticle)で生成→ko/en=migrate-translationsが翻訳。既存記事は`migrate-editor-take`で後追い付与。
- 自社の独立著作物という立場を明確化: **原文出典は記事ページに表示しない**（source_url はDB保存=重複判定用のみ）。記事末尾の著作権表記(`ArticleView.tsx` creditNote)と `/editorial` は「AI issueが事実から独自作成した著作物・無断転載/再配布/AI学習利用を禁止」と強気に明記（旧「原文出典を確認」表記は廃止）。
- 翻訳の固有名詞: **韓国語訳は企業/製品/サービス/モデル名をラテン文字のまま残す**（Microsoft/Copilot/DeepSeek/OpenAI等。ハングル音訳しない）。一般名詞(인공지능/반도체等)はハングル。日本語文字を残さないルールは継続(`lib/claude.ts` translateArticle)。
- 言語切替で新着が出ない問題への対処: `LangContext` の setLang で `router.push` 後に **`router.refresh()`** を呼び、クライアントRouter Cacheの古いロケールRSCを破棄して最新を取り直す。
- 画像はハイブリッド。Pexels優先 → gpt-image-1フォールバック。`dall-e-3`はこのアカウントで権限なし（model does not exist）。gpt-image-1は`response_format`非対応（400）、base64返却、quality=medium（コスト約1/4）、1536x1024。
- 著作権: RSS元画像（第三者著作物）は保存も表示もしない。表示するのは Pexels（再配布OK）/ gpt-image（自社所有）/ 企業ロゴ（報道目的フェアユース）のみ。
- 画像失敗は collect の results.errors に積んで可視化（無言失敗を防ぐ）。
- 時刻は created_at（=生成時刻）。表示は**絶対日時**`formatDateTime(iso, lang)`（JST固定・言語別: ja「2026年6月14日 11:56」/ ko「2026년 6월 14일 11:56」/ en「Jun 14, 2026 11:56」）。KST=JST(UTC+9)なので韓国・日本で同一表示。旧`formatRelativeTime`(相対)は残置だが表示には未使用。最上部に最新記事日時の`TopDateBar`（layout、clientで`/api/articles?limit=1`取得）。
- 記事の並び順は created_at desc（最新生成がヒーロー）。`/api/articles`と関連記事クエリ両方。
- 多言語: ko/en は collect 直後に `migrate-translations` が埋める（collect 自体はjaのみ保存＝60秒制限対策、上記フロー参照）。UIはlangで出し分け、未訳（埋まる前の数十秒）はjaフォールバック。
- **多言語ルーティングは「パスベース」(`/ja` `/ko` `/en`)**（SEO用にロケール別URLを分離。旧「単一URL＋Cookie/geoで出し分け」から移行済み）。
  - 全ページが `app/[lang]/` 配下。**ルートレイアウトも `app/[lang]/layout.tsx`**（`<html lang>`を動的化。`app/layout.tsx`は廃止）。`app/api`・`robots.ts`・`sitemap.ts`はルート直下のまま。
  - **`proxy.ts`（リポジトリ直下＝このNext16ではmiddlewareの新名称）** がロケール接頭辞の無いリクエストを検出→`/ja|ko|en`へ307リダイレクト。優先順: Cookie `lang`（手動選択）→ `x-vercel-ip-country`（KR→ko/JP→ja）→ **それ以外は既定 en（=x-default）**。matcherで`_next`・`api`・拡張子付きファイルは除外。旧`/news/[id]`共有リンクも自動リダイレクトで保存される。
  - 言語の正本はURL。`LangProvider`は`lang`をルートパラメータから受け取り、`setLang`はパスのロケール部を差し替えて`router.push`＋Cookie保存（ルート"/"再訪時にproxyが反映）。
  - **内部リンクは必ず `localePath(lang, path)`（`lib/i18n.ts`）でロケール接頭辞を付ける**（Navbar/Footer/HeroCard/NewsCard/MostPopular/SearchBox/SearchOverlay/ArticleView/contact・newsletter等）。
  - hreflangは各ページ`generateMetadata`の`alternates.languages`(ja/ko/en/x-default)で出力。
  - 注意: **ページ移動後は`.next`キャッシュを削除してからビルド**（`.next/dev/types/validator.ts`が旧パスを参照して型エラーになる）。ローカルはgeoヘッダ無し→既定 en。
- カテゴリは**3種のみ**: `AI産業`（企業・製品・投資・市場・半導体）/ `AI技術`（モデル・研究・新ツール）/ `規制・政策`。型は`ArticleCategory`、配色は`lib/categoryStyles.ts`、生成は`lib/claude.ts`のプロンプト。ホームのタブは 全て+この3つ（`TabNav`/`HomeView.tsx`の`categoryFilter`）。カテゴリ変更時はこの4箇所＋既存記事のDB移行を揃える。
- ロゴ社名はドメインから導出（`companyNameFromLogoUrl`）。主要AI企業はBRAND_NAMESで正式表記（OpenAI/NVIDIA等）。
- 既定テーマは常にライト（OS設定に追従しない）。`ThemeContext`は`useSyncExternalStore`（`<html>.dark`が正本、effect内setStateに戻さない）。
- RSS出典は独立系AIメディア**6社**: 0=TechCrunch / 1=VentureBeat(`/feed` ※末尾スラッシュ無し。`/feed/`は308) / 2=The Decoder / 3=Synced / 4=AI Business / 5=InfoQ（`lib/rss.ts`）。記事は**事実だけ抽出→独自文体で新規作成**前提なので事実利用は可。出典を複数にして同一ソース連続収集(=出典推測)も回避。**除外**: AI Times(「AI学習・活用禁止」明記、過去記事削除済) / The Verge=Vox・Condé Nast・MIT TR等(AIに強硬な大手)。403で弾く媒体(MarkTechPost/Unite.AI等)も不可。rss-parserにUA設定済。ソース増減時は collect.yml/route.ts の `RANDOM % N`(現在6)・コメント・index範囲も揃える。

## DB スキーマ（追加済み列 — 無いとINSERTが落ちる）

ALTER TABLE articles ADD COLUMN IF NOT EXISTS content_ja text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS content_ko text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS content_en text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS editor_take_ja text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS editor_take_ko text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS editor_take_en text;
-- ↑ editor_take: 記事末尾の「AI issue編集部の視点」(記者の独自解説2〜3文、言語別)。AdSense「価値の低いコンテンツ」対策＝記事ごとの独自価値/E-E-A-T向上のため。
--   collectがeditor_take_jaを保存(列が無ければ外して再挿入するので未追加でもcollectは落ちない)→ migrate-translationsがko/enを埋める。
--   既存記事は POST /api/migrate-editor-take?limit=1..20 (generateEditorTakeでja/ko/en一括生成)で後追い付与。
ALTER TABLE articles ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS logo_url text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS hashtags_ja text[];
ALTER TABLE articles ADD COLUMN IF NOT EXISTS hashtags_ko text[];
ALTER TABLE articles ADD COLUMN IF NOT EXISTS hashtags_en text[];
ALTER TABLE articles ADD COLUMN IF NOT EXISTS image_source_id text;
-- ↑ image_source_id: 採用したPexels写真ID。collectが直近60件のIDを集めて`searchStockImage(keywords, excludeIds)`に渡し、同じ写真の使い回しを避ける（記事間の画像重複防止）。未追加でも収集は動く（dedupeが無効になるだけ／best-effort update）。
-- ↑ 記事の重要キーワードのハッシュタグ(言語別)。記事ページ下部にチップ表示、英語(hashtags_en)はRSS(/feed.xml)経由でXツイートに付与。未追加でも収集は動く(null扱い)。
-- ↑ views: 記事閲覧数。MOST POPULARランキング(`/api/articles?sort=popular`)の元データ。
--   記事を開くと `/api/view` が+1。未追加でも sort=popular は新着順にフォールバックして動く。

-- ニュースレター申込フォーム(/newsletter)の追加項目。subscribers は email(unique) が既存。
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS company text;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS consent boolean DEFAULT false;
-- ↑ 未追加でも /api/subscribe は email のみで登録するフォールバックあり（フォームは壊れない）。

-- お問い合わせ(/contact → /api/contact)の保存先。未作成でもメール転送は動く（DB保存はベストエフォート）。
CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text, email text, message text,
  created_at timestamptz DEFAULT now()
);

-- ログインユーザーのプロフィール画像(アバター)。profilesは id/nickname/created_at/updated_at が既存。
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url text;
-- ↑ 未追加だとアバター保存(POST /api/avatar)が失敗する（読み込み側はselect('*')なので壊れない＝頭文字表示にフォールバック）。
-- 画像は Supabase Storage の `avatars` バケット(Public)に保存。アップロードは service role 経由(/api/avatar)なのでStorage RLS設定は不要。

## 環境変数（.env.local / Vercel 両方に）

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `PEXELS_API_KEY`（無料ストック）, `LOGODEV_TOKEN`（高解像度ロゴ、pk_...）。
※ PEXELS_API_KEY/LOGODEV_TOKEN が無くても動く（ストック→AI生成、logo.dev→DDGにフォールバック）。GEMINI_API_KEY は廃止済み。

ニュースレター配信用: `RESEND_API_KEY`（Resend、ai-issue.com認証済み）, `NEWSLETTER_SECRET`（送信API認証＋配信停止トークン署名）, `NEWSLETTER_FROM`（既定 `AI issue <news@ai-issue.com>`）, `NEXT_PUBLIC_SITE_URL`（既定 `https://ai-issue.com`、メール内リンク用）。
お問い合わせ転送用: `CONTACT_TO`（管理者の受信アドレス＝公開コードに出さない）, `CONTACT_FROM`（既定 `AI issue <contact@ai-issue.com>`）。
※X自動ポストは公式APIの有料化により撤去。`X_*` env は不要（RSSフィード`/feed.xml`＋外部無料サービス方式）。

## ニュースレター（ダイジェスト配信）

- 申込: `/newsletter`（詳細フォーム: 氏名*・会社・役職・連絡先・メール*＋個人情報同意*）→ `/api/subscribe` → subscribers。
- 配信: `POST /api/newsletter/send`（`Authorization: Bearer NEWSLETTER_SECRET`）。cron-job.orgが毎日 **JST 08:00 = UTC 23:00**（cron `0 23 * * *`）に叩く。前日のJST 1日分(00〜24時)の記事をまとめ、Resendで購読者全員へ。各記事は `SITE_URL/news/[id]` へリンク。記事0件ならスキップ。
- 配信停止: メール内リンク → `GET /api/unsubscribe?e=&t=`（HMAC署名トークン検証 → subscribers削除）。
- ウィンドウ計算とHTML生成は `lib/newsletter.ts`。

## コスト目安

1記事 ≈ $0.11（Sonnet生成$0.032 + Haiku翻訳$0.013 + 画像: Pexels$0 or gpt-image medium$0.063）。
Pexelsヒット時は画像$0。約10本/日(12スロット)で月 ≈ $33前後（画像をlowにすればさらに低減）。

## 検証コマンド

- ビルド: `npm run build` / Lint: `npm run lint`（0 problems 維持）
- 収集手動テスト: dev起動後 `curl -X POST "http://localhost:3000/api/collect?source=1&limit=1"`
