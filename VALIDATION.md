# 公開準備・検証結果

実施日：2026-11-13

## 移行元と変更内容

移行元の完成版：コミット `4252c8039a315d1f92ad6fee0f7d772dc0218ec0`。
Vinext + React + TypeScript、Cloudflare Worker / ChatGPT Sites用の構成だった。

移行先：標準Next.js 16.4.6 App Router + React 19.2.6 + TypeScript、Node.js 24.x。
Next.jsは依存関係監査で修正版に更新。使用したNodeは24.22.1、npmは11.9.0。

- 画面の本文・構成・ナビゲーション・レスポンシブCSS・写真41ファイル・掲載JSONを移行元と比較し、一致を確認。
- CSSのGoogle Fonts読込部分だけを、同じ書体のローカルWOFF2へ置換。フォント126ファイルを同梱し、SILライセンスを添付。
- クライアントの機能変更はTurnstileの`action: contact`追加のみ。SNS、ギャラリー横スクロール・拡大表示は既存実装を保持。
- ネイビーのアクセント、トップの肩書き削除、ドラムセット写真追加、Affiliations削除を保持。
- 問い合わせのWorker処理をNext.js Route Handlerへ移行。
- 公開ドメインのハードコードを解消し、robots/sitemap/canonical/OGPを公開設定へ連動。
- Google Drive資料の控えなど運用に不要な内部資料、未使用UI・DB雛形、Sites認証・環境依存ファイルを除外。

## 実施した確認

| 確認 | 結果 |
| --- | --- |
| `npm ci` | クリーンインストール成功 |
| `npm run build`（Production想定：HTTPSの検証用URL・SITE_PUBLIC=true） | 成功。7ページをプリレンダーし、問い合わせAPIを生成 |
| `npm run build`（環境変数未設定） | 成功。フォーム準備中・検索掲載無効で生成 |
| `npm run typecheck` | 成功 |
| `npm test` | 17件成功 |
| `npm run check:production`（上記2種類のビルド） | それぞれ7ページ・217件のHTTP確認・19件のページ内アンカー確認が成功 |
| `npm audit --omit=dev` | 既知の報告脆弱性0件 |
| デザイン・文章・写真の保全 | ページ本文・ナビ・掲載JSON・写真をバイト比較。CSSはフォント読込行以外一致 |
| OGP画像 | JPEG、1200×630を確認 |
| インストール先 | lockfileのダウンロードURLは公開npmレジストリ。内部レジストリ依存なし |

HTTP検証では次を確認：

- HOME / PROFILE / SCHEDULE / WORKS / GALLERY / LESSON / CONTACTの200応答。
- 各ページのtitle、description、日本語lang、canonical、OGPの絶対URL。
- ローカルのリンク、CSS、JS、写真、フォント、favicon。
- 存在しないページの404。`/__proto__`、`/constructor`の不正ルートも404。
- 公開時のrobots / sitemap、未公開時のクロール禁止・空サイトマップ。
- 問い合わせGETの設定応答、未設定時のPOST 503、異なるOriginのPOST 403。

単体テストでは次を確認：

- メールAPIキーや受信先を設定APIから漏らさない。
- フォーム未設定、Origin不一致、不正入力、ハニーポットを拒否する。
- CAPTCHA失敗、ホスト名不一致、action不一致ではメールを送信しない。
- Resend受付成功後にだけ成功応答。接続・プロバイダーのエラーを成功扱いしない。
- Vercel Previewホストへの対応、本文のサイズ上限、HTTPメソッド・Content-Type制限。
- 同意・入力時間・トークン・改行入力の検証。
- Production / PreviewのSEO切替、SITE_PUBLICの厳密なtrue判定、公開URLの妥当性。

## 検証範囲の限界

- **Vercelの実アカウント上でのデプロイは未実施。** この報告の「本番」はローカルの`next build` + `next start`によるProductionモード。
- Vercel側のGitHub連携、権限、環境変数、DNS、課金・利用枠はユーザーの設定後に確認する。
- 実際のAPIキーを受け取っていないため、Turnstile実認証・Resend実メールの受信は未検証。テストでは外部送信をせずモックを使用した。
- 外部の主催者／チケット／SNSのURLは元の完成版を維持。外部サービスの稼働やリンク先の将来的な変更までは保証しない。
- 見た目の維持はソース・アセット比較で確認。この移行作業では新しいブラウザの目視テストは実施していない。Vercelへアップロード後にPC・スマートフォンで最終確認する。

## アップロード後の最終確認

1. 全7ページを開く。トップ写真、ネイビー背景、SNSアイコンを確認。
2. スマートフォンでメニュー、ギャラリーの横スクロールと拡大表示、WORKS絞り込みを確認。
3. `/robots.txt`、`/sitemap.xml`、ページソースのcanonicalが正式ドメインか確認。
4. Turnstile認証後、フォームから実際に1件テストし、受信先・Reply-To・迷惑メールフォルダを確認。
5. www有無とHTTPSを主ドメインへ統一。
6. `SITE_PUBLIC=true`をProductionに設定し再デプロイ。Search Consoleにサイトマップを登録。
