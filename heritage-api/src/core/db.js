/*
 * « Base de données » en mémoire. Chaque table reprend une table du schéma SQL
 * (users, families, family_members, ...). Un redémarrage remet tout à zéro.
 */
const maintenant = () => new Date().toISOString();

class Table {
  constructor() {
    this.rows = [];
    this.prochainId = 1;
  }
  insert(donnees) {
    const t = maintenant();
    const row = { id: this.prochainId++, ...donnees, created_at: t, updated_at: t };
    this.rows.push(row);
    return row;
  }
  get(id) {
    return this.rows.find((r) => r.id === Number(id)) || null;
  }
  first(predicat) {
    return this.rows.find(predicat) || null;
  }
  where(predicat = () => true) {
    return this.rows.filter(predicat);
  }
  update(id, patch) {
    const row = this.get(id);
    if (!row) return null;
    Object.assign(row, patch, { updated_at: maintenant() });
    return row;
  }
  remove(id) {
    const i = this.rows.findIndex((r) => r.id === Number(id));
    if (i === -1) return false;
    this.rows.splice(i, 1);
    return true;
  }
  removeWhere(predicat) {
    const avant = this.rows.length;
    this.rows = this.rows.filter((r) => !predicat(r));
    return avant - this.rows.length;
  }
}

const db = {
  users: new Table(),
  families: new Table(),
  family_members: new Table(),
  family_invitations: new Table(),
  persons: new Table(),
  person_relationships: new Table(),
  albums: new Table(),
  photos: new Table(),
  stories: new Table(),
  activity_logs: new Table(),
};

module.exports = { db, maintenant };
