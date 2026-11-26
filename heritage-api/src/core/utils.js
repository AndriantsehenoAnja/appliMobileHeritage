// Minuscules sans accents, pour les recherches (« Rakotö » ≈ « rakoto »)
const normaliser = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

module.exports = { normaliser };
