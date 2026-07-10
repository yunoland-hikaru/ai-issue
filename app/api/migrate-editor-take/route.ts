import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { generateEditorTake } from '@/lib/claude';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// editor_take_ja が未設定の既存記事に「AI issue編集部の視点」(ja/ko/en)を後追い生成・保存する。
// 本文・翻訳・画像等は変更しない。AdSense「価値の低いコンテンツ」対策＝記事ごとの独自解説を付与する用途。
// POST /api/migrate-editor-take?limit=1..20
export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') ?? '5', 10), 1), 20);

  const supabase = getServiceClient();

  // 本文(content_ja)があり、editor_take_ja が未設定の記事を新しい順に取得。
  const { data: articles, error } = await supabase
    .from('articles')
    .select('id, title_ja, summary_ja, content_ja')
    .not('content_ja', 'is', null)
    .is('editor_take_ja', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!articles || articles.length === 0) {
    return NextResponse.json({ updated: 0, message: '対象記事なし（editor_take_ja=null は0件）' });
  }

  const results = { updated: 0, errors: [] as string[] };

  for (const article of articles) {
    try {
      const take = await generateEditorTake(
        article.title_ja,
        article.summary_ja ?? article.title_ja,
        article.content_ja as string,
      );
      if (!take.ja) {
        results.errors.push(`No editor take generated: ${article.id}`);
        continue;
      }
      const { error: updateError } = await supabase
        .from('articles')
        .update({
          editor_take_ja: take.ja,
          editor_take_ko: take.ko || null,
          editor_take_en: take.en || null,
        })
        .eq('id', article.id);
      if (updateError) results.errors.push(`Update failed: ${article.id} — ${updateError.message}`);
      else results.updated++;
    } catch (e) {
      results.errors.push(`Failed: ${article.id} — ${String(e)}`);
    }
  }

  // ホームに編集部の視点は出ず、記事詳細はSSRなので再検証は不要（ISR Writes を無駄に増やさない）。
  return NextResponse.json(results);
}
