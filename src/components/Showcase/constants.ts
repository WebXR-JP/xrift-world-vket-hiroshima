/** 広場のブースに映す番号を、全員で共有する状態の ID */
export const SHOWCASE_STATE_ID = 'vket-hiroshima/showcase'

/** 自動のときに次のブースへ替わる間隔 */
export const AUTO_INTERVAL_MS = 10_000

/** 選んでから自動へ戻れるようになるまで */
export const HOLD_MS = 5 * 60_000

/** カメラゾーンに人がいるかを調べる間隔 */
export const ZONE_CHECK_INTERVAL_MS = 1_000

/** カメラゾーン（広場の中心から半径 5m。ブースの中と前）。ワールドの原点を基準にした XZ */
export const CAMERA_ZONE = { x: 0, z: 0, radius: 5 } as const
