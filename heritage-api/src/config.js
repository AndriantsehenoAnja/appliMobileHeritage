/* Configuration (variables d'environnement facultatives) */
module.exports = {
  PORT: process.env.PORT || 3000,
  LATENCE_MS: Number(process.env.LATENCE_MS || 300), // simule un réseau mobile (LATENCE_MS=0 pour désactiver)
  SECRET: process.env.JWT_SECRET || 'heritage-dev-secret-a-changer',
  TOKEN_TTL_S: 7 * 24 * 3600, // validité du jeton : 7 jours
  INVITATION_TTL_JOURS: 7,
  SEED: process.env.SEED !== '0', // données de démonstration (SEED=0 pour désactiver)
};
