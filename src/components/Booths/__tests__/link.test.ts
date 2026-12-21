import { describe, expect, it } from 'vitest'
import { EXHIBITORS } from '../../../exhibitors'
import {
  BOOTH_LINK_ID_PREFIX,
  BOOTH_PANEL_LINK_ID_PREFIX,
  BOOTH_VIDEO_LINK_ID_PREFIX,
  boothLinkIndex,
  boothLinkTarget,
  boothVideoLinkIndex,
  linkConfirmOptions,
  linkHost,
  linkInteractionText,
  youtubeConfirmOptions,
} from '../link'

describe('linkHost', () => {
  it('ドメイン名を取り出し、先頭の www. を外す', () => {
    expect(linkHost('https://www.example.com/a?b=1')).toBe('example.com')
    expect(linkHost('https://shop.example.jp')).toBe('shop.example.jp')
  })

  it('https でない・読めない URL は開かない', () => {
    expect(linkHost('http://example.com')).toBeNull()
    expect(linkHost('javascript:alert(1)')).toBeNull()
    expect(linkHost('example.com')).toBeNull()
    expect(linkHost('')).toBeNull()
  })
})

describe('文言', () => {
  it('照準の文字はドメイン名入り、確認は出展名と URL を全部', () => {
    expect(linkInteractionText('example.com')).toBe('サイトを見る（example.com）')
    expect(linkConfirmOptions('カフェ', 'https://example.com/a')).toEqual({
      title: '「カフェ」のページを開きます',
      message: 'https://example.com/a',
      confirmLabel: '開く',
      cancelLabel: 'やめる',
    })
  })
})

describe('boothLinkTarget', () => {
  it('出展者のブースは、その出展者のサイト。ブランクブースは null', () => {
    expect(boothLinkTarget(0)).toMatchObject({ name: EXHIBITORS[0].name, url: EXHIBITORS[0].url })
    expect(boothLinkTarget(EXHIBITORS.length)).toBeNull()
  })
})

describe('boothLinkIndex', () => {
  it('機の布と左の脇のパネルの Interactable の id から、ブースの番号を読む', () => {
    expect(boothLinkIndex(`${BOOTH_LINK_ID_PREFIX}0`)).toBe(0)
    expect(boothLinkIndex(`${BOOTH_LINK_ID_PREFIX}12`)).toBe(12)
    expect(boothLinkIndex(`${BOOTH_PANEL_LINK_ID_PREFIX}7`)).toBe(7)
  })

  it('知らない・壊れた id は null', () => {
    expect(boothLinkIndex('vket-booth-link-')).toBeNull()
    expect(boothLinkIndex('vket-booth-link-x')).toBeNull()
    expect(boothLinkIndex('vket-booth-panel-link-1x')).toBeNull()
    expect(boothLinkIndex('vket-other-1')).toBeNull()
  })
})

describe('boothVideoLinkIndex と YouTube の確認', () => {
  it('動画の画面の ID から番号を読み、ほかの ID は null', () => {
    expect(boothVideoLinkIndex(`${BOOTH_VIDEO_LINK_ID_PREFIX}3`)).toBe(3)
    expect(boothVideoLinkIndex(`${BOOTH_VIDEO_LINK_ID_PREFIX}12`)).toBe(12)
    expect(boothVideoLinkIndex(`${BOOTH_VIDEO_LINK_ID_PREFIX}`)).toBeNull()
    expect(boothVideoLinkIndex(`${BOOTH_VIDEO_LINK_ID_PREFIX}x`)).toBeNull()
    expect(boothVideoLinkIndex(`${BOOTH_PANEL_LINK_ID_PREFIX}1`)).toBeNull()
  })

  it('確認ダイアログは YouTube を開く文言で、URL を全部見せる', () => {
    expect(youtubeConfirmOptions('カフェ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
      title: '「カフェ」の紹介動画を開きます',
      message: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      confirmLabel: 'YouTubeで開く',
      cancelLabel: 'やめる',
    })
  })
})
