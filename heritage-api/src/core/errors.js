class HttpError extends Error {
  constructor(status, message, erreurs) {
    super(message);
    this.status = status;
    this.erreurs = erreurs;
  }
}

module.exports = {
  HttpError,
  introuvable: (msg) => new HttpError(404, msg),
  interdit: (msg) => new HttpError(403, msg),
  conflit: (msg) => new HttpError(409, msg),
  invalide: (msg, erreurs) => new HttpError(422, msg || 'Données invalides.', erreurs),
};
