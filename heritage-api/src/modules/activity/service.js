const { db } = require('../../core/db');

// Enregistre une ligne dans le journal (appelé par les autres modules).
function consigner(familyId, userId, action, entityType = null, entityId = null, description = null) {
  return db.activity_logs.insert({
    family_id: familyId,
    user_id: userId || null,
    action,
    entity_type: entityType,
    entity_id: entityId,
    description,
  });
}

// Journal d'un espace, du plus récent au plus ancien.
function lister(familyId, { limit, entity_type, user_id, before } = {}) {
  const max = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
  return db.activity_logs
    .where(
      (l) =>
        l.family_id === familyId &&
        (!entity_type || l.entity_type === entity_type) &&
        (!user_id || l.user_id === Number(user_id)) &&
        (!before || l.id < Number(before)) // pagination : ?before=<id du dernier élément reçu>
    )
    .sort((a, b) => b.id - a.id)
    .slice(0, max)
    .map((l) => {
      const u = l.user_id ? db.users.get(l.user_id) : null;
      return { ...l, user: u ? { id: u.id, first_name: u.first_name, last_name: u.last_name } : null };
    });
}

module.exports = { consigner, lister };
