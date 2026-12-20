# XRift World Template

XRiftで動作するWebXRワールドを作成するための公式テンプレートです。

## 概要

このテンプレートは、XRift CLIで新しいワールドプロジェクトを作成する際に使用されます。React Three Fiber、Rapier物理エンジン、Three.jsを使用した3Dワールドの基本構成がセットアップ済みで、すぐに開発を始められます。

## このテンプレートに含まれる機能

- **React Three Fiber**: Reactコンポーネントとして3Dシーンを構築
- **Rapier物理エンジン**: リアルな物理演算（衝突判定、重力など）
- **Three.js**: WebGLベースの3Dグラフィックス
- **Module Federation**: XRiftプラットフォームでの動的読み込み対応（`three/addons` を shared 依存として利用可能）
- **TypeScript**: 型安全な開発環境
- **サンプルワールド**: 物理演算やオブジェクト配置の実装例

## 使い方

### 1. XRift CLIをインストール

```bash
npm install -g @xrift/cli
```

### 2. XRiftにログイン

```bash
xrift login
```

### 3. 新しいワールドプロジェクトを作成

```bash
xrift create world my-world
```

### 4. 開発サーバーを起動

```bash
cd my-world
npm install
npm run dev
```

ブラウザで http://localhost:5173 を開くと、一人称視点でワールドを確認できます。

| 操作 | キー |
|------|------|
| 視点操作 | 画面クリックでマウスロック → マウス移動 |
| 移動 | W / A / S / D |
| ジャンプ | Space・E |
| インタラクト | 照準を合わせてクリック |
| マウスロック解除 | ESC |
| ダッシュボードを開く | ESC（マウスロックしていないとき）・右上の ☰ |

#### デバッグウィンドウで確かめる

ダッシュボードの「開発向け設定」でデバッグウィンドウをオンにすると、本番と同じく画面の左に FPS・ジオメトリとテクスチャの数・VRAM の概算・位置や移動の状態が出ます。物を置く位置や、ワールドの重さを確かめるのに使えます。

#### スマートフォンの操作で確かめる

Chrome の DevTools のデバイスモード（タッチ）で開くと、本番と同じ仮想ジョイスティックとボタン（掴む／離す・インタラクト・ジャンプ）が出ます。画面をなぞると見回せます。同じ LAN のスマートフォンからは `npm run dev -- --host` で開けます。

#### VR で確かめる

画面右上の「🥽 Enter VR」から VR に入れます。ヘッドセットが無くても、localhost ではエミュレーター（Meta Quest 3 相当）の操作パネルでコントローラーを動かして試せます。

| 操作 | コントローラー |
|------|------|
| 移動 | 左スティック |
| 回転 | 右スティック（45° ずつ） |
| ジャンプ・座席から降りる | A |
| インタラクト | トリガー（手はピンチ） |
| 掴む / 置く | グリップを握る / 離す（持っている手のトリガーで「使う」） |

ヘッドセット（Quest など）で開くときは、WebXR に HTTPS が必要なので次のコマンドで起動し、ヘッドセットのブラウザで表示される `https://<PC の IP>:5173` を開きます（自己署名の証明書なので、警告が出たら続行してください）。

```bash
npm run dev:vr
```

### 5. ビルド

```bash
npm run build
```

## 開発コマンド

```bash
# 開発サーバー起動（ホットリロード有効）
npm run dev

# ヘッドセットから開ける HTTPS の開発サーバー起動
npm run dev:vr

# プロダクションビルド
npm run build

# ビルド結果のプレビュー
npm run preview

# TypeScript型チェック
npm run typecheck

# テスト
npm test

# 出展者のデータの取り込み（下の「出展者のデータを更新する」）
npm run import:exhibitors -- --from <書き出し先>
```

## 出展者のデータを更新する

ブースの絵と案内板の出展名は、入稿システム（`xrift-vket-hiroshima-entry`。非公開リポジトリ）で作り、書き出したものを取り込みます。

```bash
# 1. 入稿システムのリポジトリで、掲載可の応募を書き出す（出力先はリポジトリの外にする）
#    手元の入稿システムから書き出すときは、QR の転送 URL の公開アドレスに本番を指定する
npm run export -- --out ../xrift-vket-hiroshima-export --public-base https://xrift-vket-hiroshima-entry.pages.dev

# 2. このリポジトリで取り込む
npm run import:exhibitors -- --from ../xrift-vket-hiroshima-export

# 3. 見た目を確かめてから、アップロードする
npm run dev        # http://localhost:5173/preview.html?view=camera&select=0 など
npm test
xrift upload world
```

取り込みが置き換えるもの:

| ファイル | 内容 |
|------|------|
| `assets-src/exhibitors/` | 元の絵（`panels/`・`labels/`・`blank/`）と JSON。公開される `public/` には入らない |
| `src/exhibitors/exhibitors.json` | ワールドが読む出展者のデータ。手で直さない |
| `public/booth-atlas.webp` | 全ブースの小さい絵（1024 × 1024）。遠くのブースはこれで描く |
| `public/booth-hd/<セル>.webp` | セルごとの大きい絵（1024 × 512）。近くのブース（PC 20m・VR 28m 以内、近い順に 8 個まで）と広場のブースだけ、読み終えたら差し替える |
| `public/board-atlas.webp` | 案内板と広場の QR の札が使う絵（出展名・QR・案内板のアイコン。元の解像度のまま。大きさは出展者の数で決まる） |

- **このリポジトリは公開です。** `exhibitors.json` に `id`・`name`・`description`・`url`・`shortUrl` 以外の項目（担当者名や Discord ID など）があれば、取り込みは止まります
- `shortUrl` は、入稿システムの短い転送 URL（`<入稿システムの公開アドレス>/go/<出展者の ID の先頭 8 字>`。掲載可の出展者のときだけ `url` へ転送する）。`https://` で始まり 80 字以内でないと止まります。`shortUrl` の無い古い書き出しも止まるので、入稿システムで書き出し直します
- 1 つでも誤りがあれば、何も変えずに止まり、誤りの一覧を出します
- 出展者は 1〜26 組（段のブースは 6・8・12 の 26 個）。番号の小さいブース（下の段の西）から 1 組ずつ入り、余ったブースは「出展者募集中」のブランクブースになります。文言は入稿システムの `src/config/event.ts` で変えます（見出しを変えたら `src/exhibitors/index.ts` の `BLANK_BOOTH_LABEL` も合わせる）
- ブースは 5 面の屏風の壁と床、その中に長机 2 台。壁 5 面には出展者の背景画像 1 枚を、折れ目で切らずに続けて貼ります（縦横比は広げた壁の 7.19 × 2.64m。テンプレートは入稿システムが配る）。机の布の色は入稿システムが出展者の ID から決めて絵に描き込み、机の上の頒布物とポップの札の並べ方（3 通り）はワールドが同じ ID から決めます（`src/components/Booths/items.ts`）。ブランクブースは布を掛けず、「出展者募集中」の札を立てます
- 机（布とポップの札）を押すと、確認のダイアログを出してから出展者のサイトを新しいタブで開きます（`src/components/Booths/components/BoothLinks`）。ブランクブースは押せません。紹介文はワールドには出しません（`exhibitors.json` には残る）
- 広場のブースの横に、映している出展者の QR の案内板を立てます（`src/components/Booths/components/QrStand`。段のブースには出しません）。QR には出展者の `url` ではなく `shortUrl` を入れます（長い URL ほど QR が細かくなり、現地のスクリーン越しに読めなくなるため）。QR は取り込みのときに描いて案内板の絵（`board-atlas.webp`）に入れます（`scripts/lib/qrTile.ts`。誤り訂正は L）。`shortUrl` は `pages.dev` のアドレスで 56 字（4 型、33 × 33）、独自ドメインで 38 字（3 型）で、固定カメラの絵（1280 × 720）で QR の 1 マスが 3px 以上になります
- 机の「サイトを見る」は、転送を挟まず `url` を直接開きます
- 絵の画質や並べ方（`scripts/lib/boothAtlas.ts`・`scripts/lib/boardAtlasImage.ts`）を変えたときは、`npm run import:exhibitors -- --from assets-src/exhibitors` で組み直せます
- ブースの絵は遠近で 2 通り（LOD）。小さい絵はセルごとに 256 × 128 の枠へ縮めて置き、まわりを絵の端の色で埋めます（遠くでミップマップが隣のセルの色を拾わないように）。決めた数値は `src/components/Booths/lod.ts`

見た目確認ページ（`preview.html`）の `view` は、`overview`（全景）・`camera`（広場のブース）・`booth`（段のブース）・`blank`（ブランクブース）・`board`（案内板）・`tier`（2 段目の通路から段を見る。大きい絵の数とドローコールを確かめる）です。

## 物理設定（physics）

xrift.jsonの`world.physics`セクションでワールドの物理動作をカスタマイズできます。

| 設定 | 型 | デフォルト | 説明 |
|------|-----|---------|------|
| `gravity` | number | 9.81 | 重力の強さ |
| `allowInfiniteJump` | boolean | true | 無限ジャンプを許可するか |
| `allowFly` | boolean | true | 浮遊モード（フライモード）を許可するか |
| `respawnThreshold` | number | -10 | この高さ（Y 座標）を下回るとスポーン地点へ戻す。スポーン地点より低くする |

### 例：アスレチックワールド（無限ジャンプ禁止）

```json
{
  "world": {
    "physics": {
      "allowInfiniteJump": false
    }
  }
}
```

### 例：低重力ワールド

```json
{
  "world": {
    "physics": {
      "gravity": 3.0
    }
  }
}
```

## AI Agent Skills

AIコーディングエージェントを使ってワールドを制作する場合、以下のコマンドでXRiftワールド制作に必要な情報をエージェントに取り込めます。

```bash
npx skills add WebXR-JP/xrift-skills
```

対応エージェント: Claude Code, Cursor, Copilot, Codex 等（40以上）

## ドキュメント

ワールド開発の詳細（アセットの読み込み、SpawnPoint、Interactable、useInstanceStateなど）については、公式ドキュメントをご覧ください。

**[docs.xrift.net](https://docs.xrift.net)**

## 関連リンク

- [xrift-world-components](https://github.com/WebXR-JP/xrift-world-components) - ワールド開発用コンポーネントライブラリ
- [xrift-cli](https://github.com/WebXR-JP/xrift-cli) - XRift CLI
- [XRift](https://xrift.net) - XRiftプラットフォーム

## サポート

- Issues: [GitHub Issues](https://github.com/WebXR-JP/xrift-world-template/issues)

## ライセンス

MIT
