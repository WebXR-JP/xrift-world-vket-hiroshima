/**
 * 近くの段のブース＋広場のブースから、紹介動画・3D オブジェクトを出すブースを選ぶ。
 * ブランクブースは飛ばし、動画・3D オブジェクトがある出展者だけを返す
 */
import { EXHIBITORS, type Exhibitor, type ModelPlacement } from '../../exhibitors'
import type { BoothDress } from './dressing'
import type { BoothPlacement } from './layout'

export type BoothExhibitor = {
  /** 並びの番号（段のブースの番号、または広場のブース） */
  index: number
  exhibitor: Exhibitor
  placement: BoothPlacement
}

/** 近いブース＋広場のブースのうち、出展者のいるブース。ブランクブースは飛ばす */
export const boothExhibitors = (
  placements: readonly BoothPlacement[],
  dresses: readonly BoothDress[],
  near: readonly number[],
  exhibitors: readonly Exhibitor[] = EXHIBITORS,
): BoothExhibitor[] =>
  near.flatMap((index) => {
    const dress = dresses[index]
    const placement = placements[index]
    if (!dress || !placement || dress.blank) return []
    const exhibitor = exhibitors[dress.cell]
    return exhibitor ? [{ index, exhibitor, placement }] : []
  })

export type BoothVideo = BoothExhibitor & { videoUrl: string }

/** 近いブース＋広場のブースで、YouTube の紹介動画がある出展者のもの */
export type BoothYouTube = BoothExhibitor & { youtubeUrl: string }

export const boothYouTubeTargets = (
  placements: readonly BoothPlacement[],
  dresses: readonly BoothDress[],
  near: readonly number[],
  exhibitors: readonly Exhibitor[] = EXHIBITORS,
): BoothYouTube[] =>
  boothExhibitors(placements, dresses, near, exhibitors).flatMap((target) =>
    target.exhibitor.youtubeUrl ? [{ ...target, youtubeUrl: target.exhibitor.youtubeUrl }] : [],
  )

export type BoothStanding = BoothExhibitor & {
  standingUrl: string
  standingScale: number
  standingOffsetX: number
}

/** 近いブース＋広場のブースで、立ち絵画像がある出展者のもの */
export const boothStandingTargets = (
  placements: readonly BoothPlacement[],
  dresses: readonly BoothDress[],
  near: readonly number[],
  exhibitors: readonly Exhibitor[] = EXHIBITORS,
): BoothStanding[] =>
  boothExhibitors(placements, dresses, near, exhibitors).flatMap((target) =>
    target.exhibitor.standingUrl
      ? [
          {
            ...target,
            standingUrl: target.exhibitor.standingUrl,
            standingScale: target.exhibitor.standingScale ?? 1,
            standingOffsetX: target.exhibitor.standingOffsetX ?? 0,
          },
        ]
      : [],
  )

/** 近いブース＋広場のブースで、紹介動画がある出展者のもの */
export const boothVideoTargets = (
  placements: readonly BoothPlacement[],
  dresses: readonly BoothDress[],
  near: readonly number[],
  exhibitors: readonly Exhibitor[] = EXHIBITORS,
): BoothVideo[] =>
  boothExhibitors(placements, dresses, near, exhibitors).flatMap((target) =>
    target.exhibitor.videoUrl ? [{ ...target, videoUrl: target.exhibitor.videoUrl }] : [],
  )

export type BoothModel = BoothExhibitor & {
  modelUrl: string
  modelPlacement: ModelPlacement
  /** 自動フィットの倍率（無いモデルは 1） */
  modelScale: number
}

/** 近いブース＋広場のブースで、3D オブジェクトがある出展者のものをすべて展開する */
export const boothModelTargets = (
  placements: readonly BoothPlacement[],
  dresses: readonly BoothDress[],
  near: readonly number[],
  exhibitors: readonly Exhibitor[] = EXHIBITORS,
): BoothModel[] =>
  boothExhibitors(placements, dresses, near, exhibitors).flatMap((target) =>
    (target.exhibitor.models ?? []).map(({ modelUrl, modelPlacement, modelScale }) => ({
      ...target,
      modelUrl,
      modelPlacement,
      modelScale: modelScale ?? 1,
    })),
  )
