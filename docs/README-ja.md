<div align="center">

<img src="assets/2.0/banner.en.jpg" alt="Muse4AI — 創業者はひとり。AI のチームがまるごと。" width="100%" />

# Muse4AI

### 創業者はひとり。AI のチームがまるごと。

Muse4AI は無料のオープンソースのデスクトップアプリです。あなたの Muse アカウントを 1 つずつ、それぞれ独自のアイデンティティ、メモリ、スキルを持つ名前付きの AI 社員に変え、Claude、ChatGPT、Cursor、そのほか任意の MCP または REST エージェントから仕事を頼んだり管理したりできるようにします。

[**Webサイト**](https://muse4ai.andrewbabo.com/ja) ·
[**AIチーム**](https://muse4ai.andrewbabo.com/ja/workforce) ·
[**ダウンロード**](https://muse4ai.andrewbabo.com/ja/download) ·
[**ガイド**](https://muse4ai.andrewbabo.com/ja/docs) ·
[**エージェント向け**](https://muse4ai.andrewbabo.com/ja/agents) ·
[変更履歴](../CHANGELOG.md) ·
[English](../README.md) ·
[Tiếng Việt](README-vi.md)

![MITライセンス](https://img.shields.io/badge/license-MIT-2D664D?style=flat-square)
![バージョン 2.1.1-beta.10 · 公開ベータ](https://img.shields.io/badge/version-2.1.1--beta.10%20%C2%B7%20public%20beta-B4762B?style=flat-square)
![Windows 10 / 11](https://img.shields.io/badge/Windows-10%20%2F%2011-1A50D7?style=flat-square)
![Linux x64 試験版](https://img.shields.io/badge/Linux%20x64-experimental-5F5A52?style=flat-square)
![macOS arm64 試験版](https://img.shields.io/badge/macOS%20arm64-experimental-5F5A52?style=flat-square)
![テスト 1,473 件](https://img.shields.io/badge/tests-1%2C473-2D664D?style=flat-square)

</div>

> Muse4AI 2.0 は公開ベータ版です。Windows は実際の Muse でテスト済みで、Linux ビルドと macOS ビルドは試験版です。独立した研究プロジェクトであり、Meta や Muse とは提携していません。ご自身の Muse アカウントで動作し、Muse の利用規約の遵守はご自身の責任となります。商用利用はできません。

<!-- release:start (written by scripts/launch/readme.ts; edit content/, not this block) -->
**2.1.1-beta.10:** [GitHub で Windows EXE・ZIP、Linux tar.gz、macOS zip](https://github.com/andrew-babo/muse4ai/releases/tag/v2.1.1-beta.10)。

### Muse Video 2 と Image 2。いつものエージェント、いつもの使い方。

Muse の創作が新たな一歩へ。Muse4AI はあなたのアカウントを通じて AI エージェントを Muse につなぎます。アカウントで利用可能になれば、Muse Video 2 と Muse Image 2 も同じ流れで。アイデアを伝え、作業を続け、成果物を受け取れます。

Meta は Muse Video 2 で同期音声付きの最大30秒の動画を生成できると発表しています。利用可否と実際の長さは Muse アカウントと依頼内容によります。Muse4AI はモデルを選択せず、30秒を保証しません。従来の Muse4AI の作例は8〜10秒でした。

[Muse の新機能 — Meta の発表](https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features/)。
<!-- release:end -->

## 1 つのタスクを、最初から最後まで

<img src="assets/2.0/demo-assign-task.en.gif" alt="Muse4AI の実際のスクリーンショット 4 枚: チーム、Scriptwriter へのタスクの割り当て、コード付きのタスク一覧、タスク内の回答" width="100%" />

社員に名前で、普段の言葉で仕事を頼みます。仕事は `V-0012` のようなコード付きのタスクになり、社員は独自のアイデンティティ、メモリ、スキルで回答します。回答とそのファイルは、タスクと一緒にあなたのパソコンに保存されます。

## クイックスタート

1. **インストール。** Windows 10 / 11: [ダウンロードページ](https://muse4ai.andrewbabo.com/ja/download)からインストーラーを実行します。まだコード署名されていないため、**詳細情報 → 実行** を選んでください（ページに SHA-256 が記載されています）。Linux x64 と macOS（Apple シリコン）はどちらも試験版で、同じページからアーカイブを入手できます — [Linux へのインストール](https://muse4ai.andrewbabo.com/ja/docs/install-linux) · [macOS へのインストール](https://muse4ai.andrewbabo.com/ja/docs/install-macos)。
2. **Muse アカウントを追加。** **アカウント → アカウントを追加** を開き、表示されるウィンドウで Muse にサインインします。[手順を見る](https://muse4ai.andrewbabo.com/ja/docs/add-muse-account)。
3. **社員を作成。** **社員 → 社員を作成** を開き、そのアカウントと `@scriptwriter` のようなハンドルを選びます。[Muse の社員](https://muse4ai.andrewbabo.com/ja/docs/employees)。
4. **エージェントを接続。** **設定 → APIとエージェント** を開きます。MCP エージェントに以下のアドレスを指定し、表示される 6 桁のコードで承認するか、API キー（`msk_…`）を作成します。[エージェントごとの設定](https://muse4ai.andrewbabo.com/ja/agents)。

```json
{
  "mcpServers": {
    "muse4ai": {
      "url": "http://127.0.0.1:47821/mcp"
    }
  }
}
```

5. **最初のタスクを割り当てる。**

```bash
# from a terminal or a script
muse4ai login
muse4ai assign scriptwriter "Write three opening lines for the launch video" --request-id launch-01 --wait
```

```text
# or in plain words, to an agent connected over MCP
Ask @scriptwriter for three opening lines for the launch video, wait for the answer, then show it to me with the task code.
```

## Muse4AI の社員とは？

Muse4AI の社員とは、継続して使えるプロフィールです。アイデンティティ、ソウル、メモリ、スキルを、読んで編集できるファイルとして保持し、一度に 1 つの Muse アカウント上で働きます。個別に学習させた AI モデルではありません。考えるのはそのアカウント上の Muse です。Muse4AI はプロフィールを保持し、すべての仕事にタスクコードを付け、それらすべてをあなたのパソコンにバックアップします。

<img src="assets/2.0/employee-profile.en.jpg" alt="社員のプロフィールに含まれるもの: ソウル、アイデンティティ、メモリ、スキル、バックアップ" width="100%" />

| 要素 | 保存場所 | 内容 |
| --- | --- | --- |
| アイデンティティ | `IDENTITY.md` | 社員が誰で、あなたが任せた仕事は何か |
| ソウル | `SOUL.md` | 話し方と大切にしていること |
| メモリ | `MEMORY.md` · `memory/` | あなたとあなたの仕事について学んだこと |
| スキル | `skills/` | あなたが追加した手順書。すべてのタスクで再利用されます |
| バックアップ | あなたのパソコン | 最新 30 件のスナップショット。どれでも復元でき、ZIP でエクスポートもできます |

1 人の社員は一度に 1 つの Muse アカウントを使い、1 つのアカウントで働けるのは最大 1 人の社員です。チームの規模は、あなたが所有する Muse アカウントの数と同じです。

## アカウントは変えても、社員はそのまま。

1 つのアカウントがなくなったからといって、AI 社員まで消えるべきではありません。切り替えでは、プロフィールをあなたの別の Muse アカウントへ 7 つのステップで移します: バックアップ、移行先の読み取り、計画、書き込み、読み戻しと比較、紐付け、記録。どこかのステップが失敗した場合、社員は元の場所に残り、再試行や取り消しができます。

<img src="assets/2.0/keep-the-employee.en.jpg" alt="Muse4AI のマスコットがノートを抱えて、小さな橋を渡ってある小さな家から別の家へ向かっている様子" width="100%" />

| ✅ 社員と一緒に移るもの | ➖ 古いアカウントに残るもの |
| --- | --- |
| アイデンティティ、ソウル、その他のホームファイル | 古い Muse の会話 — 追加のメッセージは、短い要約付きの新しい会話として始まります |
| メモリ — MEMORY.md と memory/ 以下のすべて | サインイン情報と、アカウントの他サービスとの連携 |
| あなたが追加したスキル | アカウント自身の設定ファイル — バックアップはされますが、別のアカウントに書き込まれることはありません |
| Muse4AI 内のハンドル、タスクコード、タスク履歴 | 利用上限 — Muse アカウントはそれぞれ、Muse が設定した独自の上限を持ちます |
| パソコンにすでにあるすべてのバックアップ |  |

<img src="assets/2.0/demo-switch-account.en.gif" alt="実際のスクリーンショット 3 枚: Account A 上の Scriptwriter、プレビュー付きの切り替えダイアログ、Account B 上の同じ社員とその履歴に残った変更" width="100%" />

> アカウントを切り替えても利用量は増えず、Muse の制限を回避する手段でもありません。ご自身のアカウントのみを使い、Muse の利用規約に従ってください。

[切り替えの仕組みを手順ごとに見る →](https://muse4ai.andrewbabo.com/ja/docs/switch-account)

## 全体の仕組み

<img src="assets/2.0/one-person-company.en.jpg" alt="あなたは普段の言葉でエージェントに頼みます。エージェントは MCP、REST、コマンドラインであなたのパソコン上の Muse4AI に接続し、Muse4AI は各社員にそれぞれの Muse アカウントで仕事を伝えます。結果はタスクコード付きで戻ってきます" width="100%" />

```text
  You ──▶ your agent (Claude · ChatGPT · Cursor · Codex · n8n · a script)
                 │   MCP · REST · CLI          asks in plain words
                 ▼
        ┌───────────────────────────┐   profiles, tasks, backups, library,
        │  Muse4AI on your computer │   keys and history stay on your disk
        └───────────────────────────┘
           │            │            │      one employee ↔ one of your Muse accounts
     @scriptwriter   @designer   @researcher
           └────────────┴────────────┘
                 ▼
               Muse  (does the thinking, under each account's own limit)
```

私たちが運営するサーバーを経由するものは何もなく、Muse4AI のアカウントもテレメトリもありません。私たちのサイトへの通信は、新しいバージョンの確認だけです。アプリはあなたのマシンから、サインイン済みのあなた自身のセッションで Muse と通信し、データを `%APPDATA%\MuseStudio`（Windows）、`~/.config/MuseStudio`（Linux）、または `~/Library/Application Support/MuseStudio`（macOS）に保存します。ただし、Muse と、あなたのエージェントを提供する企業は、送信された内容を引き続き処理します。

## エージェントにできること

エージェントにはそれぞれ専用のキーまたは専用の接続が与えられ、何を許可するかはあなたが選びます。タスクの割り当てしかできないキーからは、そのキーで割り当てたタスクだけが見えます。

接続方法は 3 つあります: 33 個のツールを備えた [MCP](https://muse4ai.andrewbabo.com/ja/docs/mcp-tools)、OpenAPI ファイル付きで `/v1` 配下にある [REST](https://muse4ai.andrewbabo.com/ja/docs/employee-api)、19 個のコマンドを備えた [`muse4ai` コマンドライン](https://muse4ai.andrewbabo.com/ja/docs/cli)です。

権限は段階的に積み上がります: `read`（状態の表示のみ）→ `generate`（作成とキャンセル）→ `staff`（社員を管理）。`staff` は、あなた自身と同じくらい信頼できるツールにだけ与えてください。

| やりたいこと | MCP | REST | `muse4ai` |
| --- | --- | --- | --- |
| チームを確認する | `employee_list` | `GET /v1/employees` | `employees` |
| タスクを割り当てる | `task_create` | `POST /v1/tasks` | `assign` |
| 回答を待つ | `task_wait` | `GET /v1/tasks/{code}/wait` | `wait` |
| 追加のメッセージを送る | `task_reply` | `POST /v1/tasks/{code}/messages` | `reply` |
| アカウントを切り替える | `employee_set_account` | `POST /v1/employees/{ref}/account` | `swap` |
| 画像や動画を作る | `muse_generate` | `POST /v1/jobs` | — |

マシン向け: 起動中のアプリの `GET /v1/openapi.json`、[llms.txt](https://muse4ai.andrewbabo.com/llms.txt)、`agent-kit/` 内の Skill。

## 作れるチーム

<img src="assets/2.0/teams.en.jpg" alt="5 つのチームの例 — マーケティング、営業、エンジニアリング、クリエイティブスタジオ、リサーチと運用 — と、自分だけのチーム用のカード" width="100%" />

ここでいう部署とは、社員にどう名前を付けてどうグループ分けするかというだけのことです。Muse4AI に組織図の機能はなく、社員同士で仕事を引き継ぐこともありません。マネージャーはあなたのエージェント、またはあなた自身です。

| チーム | 役割の例 |
| --- | --- |
| AI マーケティング部 | `@strategist` `@social-writer` `@seo` |
| AI 営業部 | `@lead-research` `@outreach` `@sales-report` |
| AI エンジニアリング部 | `@architect` `@qa` `@docs-writer` |
| AI クリエイティブスタジオ | `@creative-director` `@storyboard` `@scriptwriter` |
| AI リサーチ・運用部 | `@research-analyst` `@ops-assistant` `@knowledge` |

[AI チームのページ](https://muse4ai.andrewbabo.com/ja/workforce)には、チームごとの説明と、Muse4AI の外で必要になるものが載っています。[18 のユースケース](https://muse4ai.andrewbabo.com/ja/use-cases)もご覧ください。

## 1.0 の機能はすべてそのまま

2.0 は 1.0 の上にチームを加えたもので、何も置き換えていません: Studio、キュー、バッチ、ディスク上のライブラリ、より長い動画（最大 6 ステップ、1 チェーンあたり約 60 秒）、それぞれにプロキシを設定できる複数の Muse アカウント、あなた自身のトンネルやドメインを通じたリモートアクセス、エージェント向けの `muse_generate` と `muse_chat`。[すべての機能 →](https://muse4ai.andrewbabo.com/ja/features)

## スクリーンショット

<table>
  <tr>
    <td width="50%"><img src="../content/shots/employees-team.en@1x.webp" alt="社員 — チーム、各アカウント、作業中の内容、最新のバックアップ。" width="100%" /></td>
    <td width="50%"><img src="../content/shots/employee-page.en@1x.webp" alt="社員の詳細 — 開いて編集できるアイデンティティ、ソウル、メモリ、スキル。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>社員</b> — チーム、各アカウント、作業中の内容、最新のバックアップ。</td>
    <td align="center"><b>社員の詳細</b> — 開いて編集できるアイデンティティ、ソウル、メモリ、スキル。</td>
  </tr>
  <tr>
    <td width="50%"><img src="../content/shots/task-detail.en@1x.webp" alt="タスク — 依頼内容、回答、ファイル、追加メッセージの入力欄。" width="100%" /></td>
    <td width="50%"><img src="../content/shots/settings-api-staff.en@1x.webp" alt="APIとエージェント — エージェントごとに 1 つのキーと、あなたが選んだ権限。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>タスク</b> — 依頼内容、回答、ファイル、追加メッセージの入力欄。</td>
    <td align="center"><b>APIとエージェント</b> — エージェントごとに 1 つのキーと、あなたが選んだ権限。</td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="../content/shots/studio-video.en@1x.webp" alt="Studio — プロンプトを書き、参照画像を添付して実行。" width="100%" /></td>
    <td width="50%"><img src="../content/shots/queue-list.en@1x.webp" alt="キュー — リアルタイムの状態、サムネイル、クイックプレビュー。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>Studio</b> — プロンプトを書き、参照画像を添付して実行。</td>
    <td align="center"><b>キュー</b> — リアルタイムの状態、サムネイル、クイックプレビュー。</td>
  </tr>
  <tr>
    <td width="50%"><img src="../content/shots/library-grid.en@1x.webp" alt="ライブラリ — 作ったものすべてを、あなたのディスクに。" width="100%" /></td>
    <td width="50%"><img src="../content/shots/batch-list.en@1x.webp" alt="バッチ — たくさんのプロンプトを一度に。" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><b>ライブラリ</b> — 作ったものすべてを、あなたのディスクに。</td>
    <td align="center"><b>バッチ</b> — たくさんのプロンプトを一度に。</td>
  </tr>
</table>

## 計測結果

私たち自身のテスト結果と、その条件です。いずれも 1 回の実行結果であり、あなたのアカウントでの結果を約束するものではありません。

| | 内容 | 条件 |
| --- | --- | --- |
| **20** | 1 人の社員が同時にこなしたタスク数 | 実際の Muse で、1 つのアカウント上の 1 人の社員: 31 秒後に 20 件中 20 件が完了し、回答の取り違えはありませんでした（2026/12/07）。 |
| **96–190 s** | 社員を別のアカウントへ移すのにかかった時間 | 実際のアカウント変更 2 回: 「クリーンアップしてから読み込み」で 96 秒、「追加読み込み」で 190 秒。その後、社員は新しいアカウント上で自分が誰かを正しく答えました。 |

## 制限、プライバシー、安全性

- タスクの 1 ターンは Muse の 1 回の回答にあたり、そのアカウントの利用上限にカウントされます。Muse4AI が上限を変えることはありません。
- アプリが動作するのは、パソコンの電源が入っていて、アプリが開いている間です。スケジュール設定や社員間の引き継ぎは、あなたのエージェントの役割です。
- 回答は Muse が書いたとおりに表示されます。Muse4AI は事実確認を行いません。重要な内容は、使う前に必ず確認してください。
- *あなたの*サインイン済み Muse セッションを操作するため、Muse がサイトを変更すると動作しなくなることがあります。

## ロードマップ

予定であり、約束ではありません。日付も未定です。

- Linux と macOS で実際の Muse へのサインインをテストし、両方のビルドから「試験版」の表記を外すこと。
- コード署名済みの Windows インストーラーと、公証済みの macOS アプリ。

## 自分でビルドする

```bash
cd desktop            # Node.js 22+, no native modules
npm install
npm test              # 1,473 tests
npm run build && npm start
npm run package:win   # Windows ZIP + installer inputs
npm run package:linux # Linux x64 tar.gz (experimental)
npm run package:mac   # macOS arm64 zip (experimental, on a Mac)
```

プッシュのたびと毎週月曜日に、GitHub Actions がテスト、型チェック、依存関係とシークレットのスキャンを再実行し、公開されたインストーラーを公表済みの SHA-256 と照合します。

## コミュニティ

バグ報告やアイデア: 英語またはベトナム語で [Issue を作成](https://github.com/andrew-babo/muse4ai/issues/new/choose)してください。協力するには: [CONTRIBUTING.md](../CONTRIBUTING.md) · [行動規範](../CODE_OF_CONDUCT.md)。セキュリティの報告は非公開で: [SECURITY.md](../SECURITY.md)。

## ライセンス

[MIT](../LICENSE) © 2026 Andrew Babo。サードパーティの表示: `desktop/LICENSES/`。「Meta」と「Muse」はそれぞれの所有者の商標です。マスコットは AI で生成したイラストで、スクリーンショットはテストデータを使った実際のアプリです — [出典](assets/2.0/README.md)。
