/** Keep the same sky completion and gift mechanics, but leave the ice practice with its only v52 source. */
export function outerSkyGift(piece: string, iceActive: boolean): string {
  return iceActive && piece === 'guarding-the-centre' ? 'boxbreathing' : piece;
}
