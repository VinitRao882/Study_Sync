const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const { calculateCompatibility } = require('../utils/matchingAlgorithm');

/**
 * Helper to execute matching logic for a specific requesting user
 */
async function getMatchesForUser(requestingUser, subjectFilter = 'all', filterGhosting = true) {
  // Query other users
  const query = { _id: { $ne: requestingUser._id } };

  if (subjectFilter && subjectFilter !== 'all') {
    query.subject = subjectFilter;
  }

  const candidates = await User.find(query).populate('reliability');

  const matches = [];
  const quarantined = [];

  for (const candidate of candidates) {
    const vectorBreakdown = calculateCompatibility(requestingUser, candidate);

    const matchCardData = {
      id: candidate._id,
      name: candidate.name,
      major: candidate.major,
      university: candidate.university,
      avatar: candidate.avatar,
      subject: candidate.subject,
      goal: candidate.goal,
      environment: candidate.environment,
      pacing: candidate.pacing,
      score: vectorBreakdown.candidateScore,
      tier: candidate.reliability ? candidate.reliability.tier : 'Silver',
      tierColor: candidate.reliability ? candidate.reliability.tierColor : '#94a3b8',
      matchScore: vectorBreakdown.totalMatch,
      scheduleOverlapPts: vectorBreakdown.scheduleOverlapPts,
      goalPts: vectorBreakdown.goalPts,
      stylePts: vectorBreakdown.stylePts,
      overlapCount: vectorBreakdown.overlapCount,
      mutualSlots: vectorBreakdown.mutualSlots,
      isQuarantined: vectorBreakdown.isQuarantined,
      minAcceptedThreshold: vectorBreakdown.minAcceptedThreshold
    };

    if (vectorBreakdown.isQuarantined) {
      quarantined.push(matchCardData);
    }

    if (!filterGhosting || !vectorBreakdown.isQuarantined) {
      matches.push(matchCardData);
    }
  }

  // Sort by highest match score descending
  matches.sort((a, b) => b.matchScore - a.matchScore);
  quarantined.sort((a, b) => b.matchScore - a.matchScore);

  return {
    matches,
    quarantinedCount: quarantined.length,
    quarantined,
    requestingUserThreshold: Math.max(0, (requestingUser.reliability?.score || 70) - 10)
  };
}

// GET /api/matches - Match candidates for authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const subjectFilter = req.query.subject || req.user.subject || 'all';
    const filterGhosting = req.query.filterGhosting !== 'false';

    const result = await getMatchesForUser(req.user, subjectFilter, filterGhosting);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate study buddy matches', details: err.message });
  }
});

// GET /api/matches/:userId - Match candidates for a specific user ID
router.get('/:userId', async (req, res) => {
  try {
    const requestingUser = await User.findById(req.params.userId).populate('reliability');
    if (!requestingUser) {
      return res.status(404).json({ error: 'Requested user not found' });
    }

    const subjectFilter = req.query.subject || 'all';
    const filterGhosting = req.query.filterGhosting !== 'false';

    const result = await getMatchesForUser(requestingUser, subjectFilter, filterGhosting);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate study buddy matches', details: err.message });
  }
});

module.exports = router;
