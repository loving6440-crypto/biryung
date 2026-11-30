// V.01 동아리 탈퇴 · 재가입 — 둘 다 24시간이 걸린다.
//  · 탈퇴 신청: 24시간 동안은 아직 멤버다. 할일은 계속 채울 수 있지만 보상은 받을 수 없다. 24시간이 지나면 동아리에서 빠진다.
//  · 재가입(전에 한 번이라도 동아리에 들었던 사람이 다시 가입): 24시간 뒤에 정식 멤버가 된다. 그동안 할일은 채울 수 있지만 보상은 받을 수 없다.
//  · 처음 가입은 곧바로 된다.
export const CLUB_WAIT_MS = 24 * 3600 * 1000

/** { in, leavingLeft, joiningLeft, canClaim, why } */
export function clubState(club, now = Date.now()) {
  if (!club) return { in: false, leavingLeft: 0, joiningLeft: 0, canClaim: false, why: '' }
  const leavingLeft = club.leaveAt ? Math.max(0, club.leaveAt + CLUB_WAIT_MS - now) : 0
  const joiningLeft = club.activeAt ? Math.max(0, club.activeAt - now) : 0
  const why = club.leaveAt ? '탈퇴 처리 중에는 보상을 받을 수 없다.' : joiningLeft > 0 ? '재가입 처리 중(24시간)에는 보상을 받을 수 없다.' : ''
  return { in: true, leavingLeft, joiningLeft, canClaim: !why, why }
}
/** 탈퇴 처리가 끝났는가(24시간이 지났다) */
export const leaveDone = (club, now = Date.now()) => !!(club?.leaveAt && club.leaveAt + CLUB_WAIT_MS <= now)
export const waitText = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분` }
