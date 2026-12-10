/**
 * 出展者のデータ（いまは仮の 12 組。出展名・紹介文・URL は架空）
 * scripts/generate-textures.ts からも読むので、three や React を import しない
 *
 * 出展名は案内板の UIKit の日本語フォント（常用漢字の外の字が無いことがある）で出せる字にする
 *
 * poster・icon は assets-src/exhibitors/ の中のファイル名。並び順がアトラスのセルの順になる
 */

export type Exhibitor = {
  id: string
  name: string
  description: string
  url: string
  poster: string
  icon: string
}

const entry = (n: number, id: string, name: string, description: string): Exhibitor => {
  const pad = String(n).padStart(2, '0')
  return {
    id,
    name,
    description,
    url: `https://example.com/${id}`,
    poster: `posters/poster-${pad}.png`,
    icon: `icons/icon-${pad}.png`,
  }
}

export const EXHIBITORS: readonly Exhibitor[] = [
  entry(1, 'mofu-tailor', 'もふもふ仕立て屋', '3D アバター向けの衣装を作っています'),
  entry(2, 'hakoniwa-kobo', '箱庭工房ミナト', 'みんなで遊べるワールドを作るサークル'),
  entry(3, 'night-wave', 'ナイトウェーブ', 'バーチャル空間の音楽イベントを毎月開催'),
  entry(4, 'iroha-gallery', 'いろはギャラリー', 'イラストの個展を開いています'),
  entry(5, 'kirari-atelier', 'きらりアトリエ', 'ハンドメイドのアクセサリーの店'),
  entry(6, 'saikoro-club', 'サイコロ同好会', 'ボードゲームを遊ぶ会'),
  entry(7, 'shutter-port', 'シャッター港', 'バーチャルの風景の写真展'),
  entry(8, 'gekidan-hoshikuzu', '劇団ほしくず', 'VR で演じる小さな劇団'),
  entry(9, 'cafe-shiokaze', 'カフェ潮風', 'のんびり過ごせるカフェのワールド'),
  entry(10, 'bit-shobou', 'ビット書房', '技術同人誌を書いています'),
  entry(11, 'step-lights', 'ステップライツ', 'アバターで踊るダンスチーム'),
  entry(12, 'hoshizora-terrace', '星空テラス', '星空を眺めるためのワールド'),
]
