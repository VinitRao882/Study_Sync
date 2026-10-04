const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const { calculateCompatibility } = require('../utils/matchingAlgorithm');

const ACRONYM_MAP = {
  'dsa': 'data structures',
  'os': 'operating system',
  'ml': 'machine learning',
  'ai': 'artificial intelligence',
  'cn': 'computer networks',
  'dbms': 'database management systems',
  'oop': 'object oriented programming',
  'se': 'software engineering'
};

function normalize(str) {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function levenshtein(a, b) {
  if (!a || !b) return (a || b).length;
  const matrix = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function isSubjectMatch(sub1, sub2) {
  if (!sub1 || !sub2) return false;
  const s1 = sub1.trim().toLowerCase();
  const s2 = sub2.trim().toLowerCase();
  if (s1 === s2) return true;

  // Acronym check
  const exp1 = ACRONYM_MAP[s1] || s1;
  const exp2 = ACRONYM_MAP[s2] || s2;
  if (exp1 === exp2) return true;

  const n1 = normalize(exp1);
  const n2 = normalize(exp2);
  if (n1 === n2) return true;
  if (n1.includes(n2) || n2.includes(n1)) return true;

  // Plural / singular normalization
  if (n1.replace(/s$/, '') === n2.replace(/s$/, '')) return true;

  // Typo tolerance: Levenshtein distance <= 2 (handles "Operating Sytem" vs "Operating System")
  if (Math.min(n1.length, n2.length) >= 4 && levenshtein(n1, n2) <= 2) return true;

  // Token matching (all words from filter present in subject or vice-versa)
  const tokens1 = s1.split(/\s+/).filter(Boolean);
  const tokens2 = s2.split(/\s+/).filter(Boolean);
  if (tokens2.length > 0 && tokens2.every(t2 => tokens1.some(t1 => t1 === t2 || levenshtein(t1, t2) <= 1))) {
    return true;
  }
  if (tokens1.length > 0 && tokens1.every(t1 => tokens2.some(t2 => t2 === t1 || levenshtein(t1, t2) <= 1))) {
    return true;
  }

  return false;
}

function candidateMatchesFilter(candidate, filter) {
  if (!filter || filter === 'all') return true;
  if (isSubjectMatch(candidate.subject, filter)) return true;
  if (Array.isArray(candidate.subjects)) {
    if (candidate.subjects.some(sub => isSubjectMatch(sub, filter))) return true;
  }
  return false;
}

/**
 * Helper to execute matching logic for a specific requesting user
 */
async function getMatchesForUser(requestingUser, subjectFilter = 'all', filterGhosting = true) {
  // Query all other active users
  const candidates = await User.find({ _id: { $ne: requestingUser._id } }).populate('reliability');

  const matches = [];
  const quarantined = [];

  for (const candidate of candidates) {
    // Check if candidate matches the requested subject filter
    if (!candidateMatchesFilter(candidate, subjectFilter)) {
      continue;
    }

    const vectorBreakdown = calculateCompatibility(requestingUser, candidate);

    const matchCardData = {
      id: candidate._id,
      name: candidate.name,
      major: candidate.major,
      university: candidate.university,
      avatar: candidate.avatar,
      subject: candidate.subject,
      subjects: candidate.subjects || [],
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
      isExactSubjectMatch:
        isSubjectMatch(candidate.subject, requestingUser.subject) ||
        (Array.isArray(candidate.subjects) && candidate.subjects.some(s => isSubjectMatch(s, requestingUser.subject))) ||
        (Array.isArray(requestingUser.subjects) && requestingUser.subjects.some(s => isSubjectMatch(candidate.subject, s))) ||
        isSubjectMatch(candidate.subject, subjectFilter) ||
        (Array.isArray(candidate.subjects) && candidate.subjects.some(s => isSubjectMatch(s, subjectFilter)))
    };

    if (vectorBreakdown.isQuarantined) {
      quarantined.push(matchCardData);
    }

    if (!filterGhosting || !vectorBreakdown.isQuarantined) {
      matches.push(matchCardData);
    }
  }

  // Fetch all unique course subjects registered across all users
  const distinctPrimary = await User.distinct('subject');
  const distinctArray = await User.distinct('subjects');
  const availableSubjects = Array.from(new Set([...distinctPrimary, ...distinctArray]))
    .map(s => s && s.trim())
    .filter(Boolean)
    .sort();

  // Sort by highest match score descending
  matches.sort((a, b) => b.matchScore - a.matchScore);
  quarantined.sort((a, b) => b.matchScore - a.matchScore);

  return {
    matches,
    availableSubjects,
    quarantinedCount: quarantined.length,
    quarantined,
    requestingUserThreshold: Math.min(60, Math.max(0, (requestingUser.reliability?.score || 70) - 10))
  };
}

// GET /api/matches - Match candidates for authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const subjectFilter = req.query.subject || 'all';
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
