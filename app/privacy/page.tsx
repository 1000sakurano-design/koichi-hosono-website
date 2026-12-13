import {pageMetadata} from '@/lib/page-info';
import {StructuredData} from '@/components/structured-data';

export const metadata = pageMetadata('privacy');
export default function Privacy() {
  return <main id="main" className="inner-page privacy-page"><StructuredData page="privacy"/>
    <div className="page-title"><h1>Privacy<span>プライバシーポリシー</span></h1></div>
    <section><h2>アクセス解析とCookie</h2>
      <p>細野幸一公式サイトでは、どのページが読まれているか、演奏・録音・レッスンの問い合わせにつながっているかを把握し、サイトを改善するためにGoogle Analytics 4を使用します。</p>
      <p>同意すると、Googleのタグを読み込み、Google LLCの解析サービスに、閲覧ページの種類、アクセス日時、Cookieによる識別情報、端末・ブラウザーに関する情報、問い合わせの送信成功を伝えます。通信の際にはIPアドレスなどの接続情報も相手先に届きます。一部の検索サービスからの流入はサービスのドメイン単位で把握します。</p>
      <p>氏名、メールアドレス、問い合わせ本文、検索語、URLのクエリや外部リンクのアドレスは計測項目に含めません。広告向けのパーソナライズは無効にしています。</p>
      <p>初回に「同意する」「拒否する」を選べます。計測への同意は任意です。選択はこのブラウザー内に保存され、フッターの「Cookie設定」から変更できます。拒否すると以後の計測を停止し、このサイトが設定した解析Cookieを削除します。計測の有無にかかわらず公演情報の閲覧やフォームを利用できます。</p>
      <p><a href="https://policies.google.com/privacy?hl=ja" rel="noreferrer">Google プライバシーポリシー</a></p>
    </section>
    <section><h2>お問い合わせとサイトの配信</h2>
      <p>お問い合わせでは、お名前、メールアドレス、ご相談の種類と本文を、依頼の確認・返信のために利用します。送信に際し、Cloudflare Turnstileで不正送信を確認し、Resendを介してメールを届けます。サイトの配信にはVercelを利用しています。これらのサービスは、配信、認証、メール送信に必要な情報を取り扱います。</p>
      <p>情報の取り扱いについてのお問い合わせは、<a href="/contact">お問い合わせフォーム</a>からご連絡ください。</p>
    </section></main>;
}
