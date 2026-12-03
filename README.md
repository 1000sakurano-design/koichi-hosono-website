# 細野幸一 / Koichi Hosono — GitHub → Vercel公開版

完成済み公式サイトを維持したまま、標準Next.jsへ移行したソース一式です。
2026-11-13作成。HOME / PROFILE / SCHEDULE / WORKS / GALLERY / LESSON / CONTACT の7ページ。

## まず行うこと

1. このZIPをMac上で解凍する。
2. GitHubに新しいリポジトリを作る。写真や編集用データを含むため、ソースの公開を望まない場合はPrivateを選ぶ。PrivateリポジトリからもVercelのWebサイトを一般公開できる。
3. **解凍したフォルダの中身**をリポジトリのルートへアップロードする。GitHubの最上位に`package.json`、`app`、`public`が見える形にする。ZIP自体をアップロードするのではない。
4. VercelでAdd New → ProjectからそのリポジトリをImportする。
5. 下記のビルド設定と環境変数を確認してDeployする。
6. 発行されたURLで表示を確認し、Domainsで本番ドメインを追加。DNS設定はVercelの画面に表示される値に従う。
7. 本番URL・メール・Turnstileを設定した後に再デプロイし、フォームの受信テストを行う。

Macでドットから始まるファイルが見えない場合は、FinderでCommand + Shift + .を押す。
`.env.example`と`.gitignore`も含める。実際のAPIキーを記入した`.env.local`はアップロードしない。
GitHubのWebアップロードで一度に入らない場合は、フォルダ単位に分けるかGitHub Desktopを使用する。

## 1〜4. フレームワーク・Vercelビルド設定

| 設定 | 値 |
| --- | --- |
| Framework Preset | Next.js |
| Next.js | 16.4.6 |
| React / React DOM | 19.2.6 |
| TypeScript | 5.9.3 |
| Node.js Version | 24.x |
| Root Directory | `package.json`のあるディレクトリ。推奨配置ならリポジトリルート |
| Install Command | `npm ci` |
| Build Command | `npm run build`（内部では`next build`） |
| Output Directory | Next.js標準 `.next`。OverrideはOFF／自動設定のまま |
| Production Branch | 通常は`main`。選択したリポジトリの既定ブランチに合わせる |

`vercel.json`でFramework / Install / Buildを指定済み。`package.json`のenginesはNode 24.x。
`dist`や`out`は指定しない。APIがあるため`output: 'export'`による静的HTML書き出しは使用しない。
`package-lock.json`は必ずコミットし、npmで統一する。pnpmやYarnのロックファイルを追加しない。

## 5. 環境変数

Vercel → 対象Project → Settings → Environment Variablesで設定。
本番用の値は**Production**に適用する。追加・変更後は必ず再デプロイする。

| 名前 | 設定する値・用途 | 必要なタイミング |
| --- | --- | --- |
| `SITE_URL` | 本番サイトのHTTPS URL。例のドメインを流用せず、自分の正式URLを設定。パス・クエリ・#は付けない | 正式公開時に必須。canonical、OGP、sitemap、フォームの送信元照合に利用 |
| `SITE_PUBLIC` | 公開準備中は`false`、検索エンジンへの公開時は正確に`true` | `true`はProductionだけに設定 |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | TurnstileのSite Key。ブラウザへの表示が想定された公開キー | フォーム有効化に必須 |
| `TURNSTILE_SECRET_KEY` | 同じTurnstileウィジェットのSecret Key | フォーム有効化に必須。秘密情報 |
| `RESEND_API_KEY` | Resendの送信用APIキー | フォーム有効化に必須。秘密情報 |
| `CONTACT_TO_EMAIL` | お問い合わせを受信するメールアドレス | フォーム有効化に必須。サーバー側のみで利用 |
| `CONTACT_FROM_EMAIL` | Resendで認証したドメインの送信元。`表示名 <アドレス>`形式も可 | フォーム有効化に必須。サイト上には表示しない |

- 未設定でも`npm ci`と`npm run build`は成功する。フォームは準備中になり、既存のSNS案内を表示する。
- `SITE_PUBLIC=true`時は、有効なHTTPSの`SITE_URL`が必須。誤った公開設定では説明付きのビルドエラーにする。
- `SITE_PUBLIC`は検索掲載の設定であり、閲覧制限・パスワードではない。準備中の閲覧制限が必要ならVercelのDeployment Protectionで別途設定する。
- VercelのPreview環境は`SITE_PUBLIC=true`が誤って入っていてもnoindexになる。
- Previewで実メール送信も試す場合は、Preview用のAPI設定を別途用意し、発行されたPreviewホストをTurnstileに登録する。安定した本番URLでのテストを推奨。
- Vercelの`VERCEL_ENV`、`VERCEL_URL`、`VERCEL_PROJECT_PRODUCTION_URL`は自動変数。手動で作らない。
- `SITE_URL`が未設定の初回デプロイではVercelの本番ドメイン自動変数を使用する。ローカルでは`http://localhost:3000`へフォールバックする。
- 旧Sitesの`TURNSTILE_SITE_KEY`は、この版では`NEXT_PUBLIC_TURNSTILE_SITE_KEY`へ名前を変更した。
- 他サイトで使っているキーや設定は自動で引き継がれない。このサイトのVercel Projectに設定する。
- `CONTACT_TO_EMAIL`や各Secretに`NEXT_PUBLIC_`を付けない。

## 6. CONTACTフォームの送信方式とスパム対策

ブラウザ → `POST /api/contact` → Cloudflare Turnstile検証 → Resend API → 指定受信先。
VercelのNode.js Functionとして動作し、Cloudflare WorkersやChatGPTへのログインは不要。
メールはテキスト形式で送信。送信者の入力メールは`Reply-To`に入り、そのまま返信できる。
自動返信は送らない。Resendがメールを受け付けた後だけ、画面に成功を表示する。

### Resend

1. Resendで送信ドメインを追加し、案内されたDNSレコードを登録する。
2. ドメインがVerifiedになったことを確認する。
3. そのドメインから送信できるAPIキーを作成する。
4. `RESEND_API_KEY`、`CONTACT_FROM_EMAIL`、`CONTACT_TO_EMAIL`をVercelに設定。
5. 再デプロイ後にフォームからテストし、受信箱・迷惑メールフォルダ・Resendログを確認する。

フォームの入力メールを`From`には使用しない。送信元は認証した固定アドレスにする。
Resendのテスト用送信元には宛先制限があるため、正式公開時は認証済みドメインを使用する。

### Cloudflare Turnstile

1. TurnstileでManagedタイプのウィジェットを作成する。
2. 本番のホスト名を登録する。登録するのは`https://`やパスを除いたホスト名。
3. Vercel URLでもフォームを使う場合は、その正確なホスト名も必要。独自ドメインへ統一するなら主ドメインを使う。
4. Site Key / Secret Keyを上記の環境変数に設定し、再デプロイする。

クライアントの`action`は`contact`で固定済み。サーバーで成功・ホスト名・actionを照合する。
本番用にテストキーを使用しない。

実装済みの対策：

- Turnstileのサーバー検証。検証失敗時は送信しない。
- 本番URL／Vercel Preview URLとOriginの照合。
- ボット用隠し入力欄（ハニーポット）。
- 3秒未満の送信を拒否。
- 必須項目、メール形式、同意、文字数のサーバー側検証。
- 本文の受信サイズをストリームで30KBまでに制限。
- 外部通信のタイムアウトと失敗表示。
- API応答はno-store。秘密キー・送信先をブラウザへ返さない。

アプリ独自の分散レート制限は導入していない。大量アクセスへの追加対策が必要な場合は、Vercel Firewallで`/api/contact`へのPOSTにレート制限を設定する。

## SEO・OGP・favicon

- ページごとのtitle / description / canonical。
- OGP画像は`public/images/og.jpg`（1200×630）。絶対URLは`SITE_URL`から生成する。
- Twitterはsummary_large_image。
- faviconは既存デザインの`public/favicon.svg`。
- `/robots.txt`と`/sitemap.xml`をNext.jsから生成する。
- `SITE_PUBLIC=true`のProductionではindex / follow、7ページのサイトマップ、APIのクロール除外。
- 未公開／Previewではnoindex / nofollow、robots全体禁止、サイトマップは空。
- wwwあり／なしをVercelのDomainsで統一し、`SITE_URL`も同じURLにする。副ドメインは主ドメインへリダイレクトする。
- 公開後はGoogle Search Consoleで所有権を確認し、`本番URL/sitemap.xml`を送信する。

## 7. GitHubへアップロードするファイル

このフォルダ内のソース一式。完全な一覧は`FILES.txt`を参照。

| パス | 内容 |
| --- | --- |
| `app/` | 全ページ、レイアウト、CSS、フォント定義、問い合わせAPI、robots、sitemap、404 |
| `components/` | 既存ページ本文、ヘッダー・SNS、横スクロールギャラリー、フォーム |
| `content/` | WORKS / SCHEDULE、写真寸法・出典対応表 |
| `lib/` | 問い合わせ処理、公開URLとSEOの設定 |
| `public/images/` | 既存写真40点（2サイズ）＋OGP画像1点 |
| `public/fonts/` | 既存のDM Sans / Noto Sans JPのWOFF2、ライセンス |
| `public/favicon.svg` | KHのfavicon |
| `scripts/check-production.mjs` | 本番サーバーのHTTP動作検証 |
| `tests/` | フォーム・公開設定のテスト |
| `package.json` / `package-lock.json` | 必要な依存関係と固定バージョン |
| `next.config.ts` / `tsconfig.json` / `vercel.json` | Next.js / TypeScript / Vercel設定 |
| `.env.example` / `.gitignore` / `.nvmrc` | 設定項目見本、除外指定、Nodeバージョン |
| `README.md` / `VALIDATION.md` / `FILES.txt` | 公開手順、検証結果、同梱一覧 |

`node_modules`、`.next`、`.git`、実際の`.env`、APIキーは含めていない。
`next-env.d.ts`はNext.jsがビルド時に生成するため同梱していない。
Sites固有の`.openai`、`vite.config.ts`、Worker、Wrangler、ChatGPT認証・コネクター、未使用のDB・UI雛形も除外した。

## ローカルでの起動・検証

Node.js 24.xをインストールし、このフォルダで実行する。

```sh
npm ci
npm run dev
```

`http://localhost:3000`で確認する。メールを動かす場合は`.env.example`を`.env.local`にコピーして記入する。

```sh
npm run build
npm run typecheck
npm test
npm run check:production
```

`check:production`は内部で本番サーバーを起動し、検証後に停止する。メール設定を無効化して実行するため、実メールは送らない。
ビルドと検証で`SITE_URL`・`SITE_PUBLIC`・`VERCEL_ENV`を同じ値にする。フォーム／SEOの単体テストも外部へ送信しない。
独自にサーバーを起動する場合は`npm start`。

## 内容の更新

- プロフィール・レッスン・HOMEの文章：`components/site-pages.tsx`
- SCHEDULE / WORKS：`content/site.json`
- ギャラリー写真・順番：`components/site-interactive.tsx`の`galleryPhotos`
- 写真：`public/images/`。差し替え時は対応する`content/image-dimensions.json`も更新。
- SNS：`components/site-shell.tsx`
- 色・文字・余白：`app/globals.css`。アクセントは`#243B55`。
- Google Driveとは自動同期しない。更新したソースをGitHubへpushするとVercelが再ビルドする。
- SCHEDULEの当日判定は元の日本時間を維持。ページは60秒の再検証間隔を設定し、再アクセス時に更新する。

写真2番目のドラムセットは元ファイルの向きをCSSで調整している。画像自体は元の完成版と同一。
経歴・実績・料金などの事実情報は新規追加していない。SEOのProfile説明から、既に削除した所属項目への言及のみ取り除いた。

## 確認範囲と残る作業

ローカルのクリーンインストール・本番ビルド・本番サーバー・自動テストまで完了。詳細は`VALIDATION.md`。
このZIPの作成では、GitHubへのアップロード、Vercelの実デプロイ、ドメイン／DNS設定、実メールの受信は行っていない。
それらはご本人のアカウント・正式ドメイン・メール設定を入れた後の最終確認となる。
元のChatGPT Sites版には変更を加えていない。

## 公式参考資料

- https://vercel.com/docs/builds/configure-a-build
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
- https://vercel.com/docs/environment-variables/system-environment-variables
- https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots
- https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- https://resend.com/docs/send-with-nodejs
Production deployment via Vercel.