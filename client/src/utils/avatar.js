/**
 * Returns a high-quality default vector graphic avatar of a person.
 * Uses DiceBear Avataaars vector illustrations with cheerful color palettes.
 */
export const getVectorAvatar = (name = 'student', existingAvatar = null) => {
  // If user already has an SVG or dicebear avatar, keep it
  if (existingAvatar && existingAvatar.includes('dicebear.com')) {
    return existingAvatar;
  }

  const cleanSeed = encodeURIComponent((name || 'buddy').trim().toLowerCase());
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanSeed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
};
