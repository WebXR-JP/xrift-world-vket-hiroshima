import { describe, expect, it } from 'vitest'
import { EXHIBITORS } from '../../../exhibitors'
import { boothLinkTarget, linkConfirmOptions, linkHost, linkInteractionText } from '../link'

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
