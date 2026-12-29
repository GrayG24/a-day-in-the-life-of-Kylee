/**
 * Computes generous, comfortable dialogue display duration (seconds).
 * - Minimum 4.8s for short lines
 * - Scales naturally with text length
 * - Adds extra beat time for punchlines and pivotal story lines
 */
export function computeDialogueDuration(text: string, isPunchline = false): number {
  const base = Math.max(4.8, 2.6 + text.length * 0.068);
  return isPunchline ? base + 1.8 : base;
}
