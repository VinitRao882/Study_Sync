/**
 * Multi-Factor Compatibility Matching Engine
 * 40% Schedule Overlap + 40% Goal Alignment + 20% Study Style
 * Includes Anti-Ghosting Quarantine Vector: MIN_ACCEPTED = User_Score - 10
 */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BLOCKS = ['Morning', 'Afternoon', 'Evening', 'Night'];
const HOURS = ['9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM', '9 PM'];

/**
 * Calculates human-readable mutual time slots from two availability grids
 */
function getMutualSlotsSummary(gridA = [], gridB = []) {
  const mutualIndices = [];
  const minLen = Math.min(gridA.length, gridB.length);
  for (let i = 0; i < minLen; i++) {
    if (gridA[i] && gridB[i]) {
      mutualIndices.push(i);
    }
  }

  if (mutualIndices.length === 0) return 'Flexible Schedule';

  const isSimplified = minLen <= 28;

  // Format first 2-3 mutual slots
  const formatted = mutualIndices.slice(0, 2).map(idx => {
    const dayIdx = idx % 7;
    const day = DAYS[dayIdx] || 'Day';
    if (isSimplified) {
      const blockIdx = Math.floor(idx / 7);
      const block = BLOCKS[blockIdx] || 'Session';
      return `${day} ${block}`;
    } else {
      const hourIdx = Math.floor(idx / 7);
      const hour = HOURS[hourIdx] || 'Time';
      return `${day} ${hour}`;
    }
  });

  return formatted.join(', ') + (mutualIndices.length > 2 ? ` (+${mutualIndices.length - 2} more)` : '');
}

/**
 * Calculates the 40/40/20 compatibility score between requesting user and candidate
 */
function calculateCompatibility(user, candidate) {
  const userGrid = user.availabilityGrid || [];
  const candGrid = candidate.availabilityGrid || [];

  // 1. Schedule Overlap (40% Weight - max 40 points)
  let overlapCount = 0;
  const minLen = Math.min(userGrid.length, candGrid.length);
  for (let i = 0; i < minLen; i++) {
    if (userGrid[i] && candGrid[i]) {
      overlapCount++;
    }
  }

  const isSimplified = minLen <= 28;
  const targetThreshold = isSimplified ? 3 : 8; // 3 mutual study blocks or 8 hours for full score

  // Normalize: targetThreshold mutual blocks/hours = full 40 pts, proportional otherwise
  let scheduleOverlapPts = Math.min(40, Math.round((overlapCount / targetThreshold) * 40));
  if (scheduleOverlapPts < 15 && overlapCount > 0) scheduleOverlapPts = 20; // Baseline credit for any mutual overlap
  if (overlapCount === 0) scheduleOverlapPts = 15; // Baseline minimum compatibility

  // 2. Goal Alignment (40% Weight - max 40 points)
  let goalPts = 20;
  if (user.goal === candidate.goal) {
    goalPts = 40; // Exact match
  } else if (
    (user.goal === 'Aggressive Exam Prep' && candidate.goal === 'Continuous Coding Practice') ||
    (user.goal === 'Continuous Coding Practice' && candidate.goal === 'Aggressive Exam Prep')
  ) {
    goalPts = 34; // Highly compatible intensive study
  } else if (
    (user.goal === 'Continuous Coding Practice' && candidate.goal === 'Deep Conceptual Understanding') ||
    (user.goal === 'Deep Conceptual Understanding' && candidate.goal === 'Continuous Coding Practice')
  ) {
    goalPts = 30; // Methodical cadence
  } else {
    goalPts = 18; // Mismatched (e.g. casual vs aggressive)
  }

  // 3. Study Style (20% Weight - max 20 points)
  let envPts = user.environment === candidate.environment ? 10 : 4;
  let pacePts = user.pacing === candidate.pacing ? 10 : 4;
  let stylePts = envPts + pacePts;

  // Total Match Percentage (Max 100%)
  const totalMatch = Math.min(100, scheduleOverlapPts + goalPts + stylePts);

  // Anti-Ghosting Quarantine Logic
  const userReliabilityScore =
    user.reliability && typeof user.reliability.score === 'number'
      ? user.reliability.score
      : (typeof user.score === 'number' ? user.score : 70);

  const candidateReliabilityScore =
    candidate.reliability && typeof candidate.reliability.score === 'number'
      ? candidate.reliability.score
      : (typeof candidate.score === 'number' ? candidate.score : 70);

  // Anti-Ghosting Quarantine Logic:
  // Bronze tier (< 60) represents true low reliability or flake history.
  // Verified baseline students (70+ points) are trusted Silver/Gold/Diamond peers.
  const minAcceptedThreshold = Math.min(60, Math.max(0, userReliabilityScore - 10));
  const isQuarantined = candidateReliabilityScore < minAcceptedThreshold;

  return {
    totalMatch,
    scheduleOverlapPts,
    goalPts,
    stylePts,
    overlapCount,
    mutualSlots: getMutualSlotsSummary(userGrid, candGrid),
    candidateScore: candidateReliabilityScore,
    minAcceptedThreshold,
    isQuarantined
  };
}

module.exports = {
  calculateCompatibility,
  getMutualSlotsSummary
};
