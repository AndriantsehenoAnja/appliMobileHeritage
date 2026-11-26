/*
 * Petit validateur chaînable. En mode `partiel` (PATCH), les champs absents sont ignorés.
 *   const d = new Validateur(corps).texte('name', { requis: true, max: 150 }).verifier();
 * `verifier()` renvoie les données nettoyées ou lève une erreur 422 { message, erreurs }.
 */
const { invalide } = require('./errors');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class Validateur {
  constructor(corps, partiel = false) {
    this.corps = corps || {};
    this.partiel = partiel;
    this.erreurs = {};
    this.donnees = {};
  }

  _obligatoire(champ) {
    this.erreurs[champ] = `Le champ « ${champ} » est obligatoire.`;
    return this;
  }

  _absent(champ, requis) {
    if (requis && !this.partiel) this._obligatoire(champ);
    return this;
  }

  texte(champ, { requis = false, min = 1, max = 255, trim = true } = {}) {
    const val = this.corps[champ];
    if (val === undefined) return this._absent(champ, requis);
    if (val !== null && typeof val !== 'string') {
      this.erreurs[champ] = `Le champ « ${champ} » doit être du texte.`;
      return this;
    }
    const t = val === null ? '' : trim ? val.trim() : val;
    if (t === '') {
      if (requis) return this._obligatoire(champ);
      this.donnees[champ] = null;
      return this;
    }
    if (t.length < min) this.erreurs[champ] = `Le champ « ${champ} » doit contenir au moins ${min} caractères.`;
    else if (t.length > max) this.erreurs[champ] = `Le champ « ${champ} » ne doit pas dépasser ${max} caractères.`;
    else this.donnees[champ] = t;
    return this;
  }

  email(champ, { requis = true } = {}) {
    const val = this.corps[champ];
    if (val === undefined || val === null || val === '') {
      return val === undefined ? this._absent(champ, requis) : requis ? this._obligatoire(champ) : this;
    }
    const e = String(val).trim().toLowerCase();
    if (!EMAIL_RE.test(e) || e.length > 255) this.erreurs[champ] = 'Adresse email invalide.';
    else this.donnees[champ] = e;
    return this;
  }

  choix(champ, valeurs, { requis = false } = {}) {
    const val = this.corps[champ];
    if (val === undefined) return this._absent(champ, requis);
    if (val === null || val === '') return requis ? this._obligatoire(champ) : this;
    if (!valeurs.includes(val)) this.erreurs[champ] = `Valeur invalide (attendu : ${valeurs.join(', ')}).`;
    else this.donnees[champ] = val;
    return this;
  }

  date(champ, { requis = false } = {}) {
    const val = this.corps[champ];
    if (val === undefined) return this._absent(champ, requis);
    if (val === null || val === '') {
      if (requis) return this._obligatoire(champ);
      this.donnees[champ] = null;
      return this;
    }
    const d = typeof val === 'string' && DATE_RE.test(val) ? new Date(`${val}T00:00:00Z`) : null;
    if (!d || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== val) {
      this.erreurs[champ] = 'Date invalide (format attendu : AAAA-MM-JJ).';
    } else {
      this.donnees[champ] = val;
    }
    return this;
  }

  entier(champ, { requis = false, min = 1 } = {}) {
    const val = this.corps[champ];
    if (val === undefined || val === null || val === '') {
      return val === undefined ? this._absent(champ, requis) : requis ? this._obligatoire(champ) : this;
    }
    const n = Number(val);
    if (!Number.isInteger(n) || n < min) this.erreurs[champ] = `Le champ « ${champ} » doit être un entier ≥ ${min}.`;
    else this.donnees[champ] = n;
    return this;
  }

  verifier() {
    if (Object.keys(this.erreurs).length) throw invalide('Données invalides.', this.erreurs);
    return this.donnees;
  }
}

module.exports = { Validateur };
