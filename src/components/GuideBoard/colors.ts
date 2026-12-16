/**
 * 案内板の色。panel は出展名の絵の地の色にも使い、取り込みのコマンドがアトラスに塗る
 * （scripts/lib/boothAtlas.ts）。ここでは three など他のものを import しない
 */
export const BOARD_COLORS = {
  face: '#2A2560',
  rim: '#EEF0F4',
  /** WebP にしても値が変わらない色。変えると、出展名の絵の地との境目がうっすら見えることがある */
  panel: '#353179',
  tier: '#3F398C',
  stairs: '#5A54AA',
  plaza: '#4C469C',
  booth: '#EEF0F4',
  accent: '#F2B33D',
  track: '#1B1844',
  leg: '#24214F',
  /** ブランクブースの「＋」に掛ける色（アトラスの絵を暗くして、地に沈める） */
  blankTint: '#8A86B4',
} as const
