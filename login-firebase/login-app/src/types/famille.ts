export type Role = 'owner' | 'admin' | 'editor' | 'contributor' | 'reader';
export type RoleInvitable = Exclude<Role, 'owner'>;

export const RANG: Record<Role, number> = { owner: 5, admin: 4, editor: 3, contributor: 2, reader: 1 };

export const LIBELLE_ROLE: Record<Role, string> = {
  owner: 'Propriétaire',
  admin: 'Administrateur',
  editor: 'Éditeur',
  contributor: 'Contributeur',
  reader: 'Lecteur',
};

export const DESCRIPTION_ROLE: Record<Role, string> = {
  owner: "Tous les droits, dont la suppression de l'espace.",
  admin: "Gère l'espace, invite des membres et change leurs rôles.",
  editor: 'Ajoute, modifie et supprime toutes les personnes.',
  contributor: 'Ajoute des personnes et gère uniquement les siennes.',
  reader: 'Consulte les informations, sans les modifier.',
};

export const ROLES_ORDRE: Role[] = ['owner', 'admin', 'editor', 'contributor', 'reader'];

export interface Famille {
  id: string;
  name: string;
  description: string | null;
  cover_image: string | null;
  created_by: string;
}

export interface FamilleAvecRole {
  famille: Famille;
  role: Role;
}

export interface Membre {
  id: string; // `${family_id}_${user_id}`
  family_id: string;
  user_id: string;
  role: Role;
  first_name: string;
  last_name: string;
  email: string;
}

export type StatutInvitation = 'pending' | 'accepted' | 'expired' | 'cancelled';

export interface Invitation {
  token: string;
  family_id: string;
  family_name: string;
  email: string;
  role: RoleInvitable;
  invited_by: string;
  status: StatutInvitation; // 'expired' est déduit de expires_at
  expires_at: Date;
}

export type Genre = 'male' | 'female' | 'other' | 'unknown';
export const LIBELLE_GENRE: Record<Genre, string> = {
  male: 'Homme',
  female: 'Femme',
  other: 'Autre',
  unknown: 'Inconnu',
};

export interface Personne {
  id: string;
  family_id: string;
  first_name: string;
  last_name: string;
  gender: Genre;
  birth_date: string | null; // AAAA-MM-JJ
  birth_place: string | null;
  death_date: string | null;
  death_place: string | null;
  biography: string | null;
  profile_photo: string | null;
  created_by: string | null;
}

export type TypeRelation = 'parent' | 'spouse';

/** parent : person_id est le parent de related_person_id. spouse : conjoints (person_id < related_person_id). */
export interface Relation {
  id: string;
  family_id: string;
  person_id: string;
  related_person_id: string;
  relationship_type: TypeRelation;
  created_by: string;
}

export type DonneesPersonne = Omit<Personne, 'id' | 'family_id' | 'created_by'>;

/** Résultat du formulaire « Nouvelle personne » : les liens sont créés après la personne (a/b vides = la nouvelle personne). */
export interface ResultatPersonne {
  donnees: DonneesPersonne;
  liens: { type: TypeRelation; a: string; b: string }[];
}

/* ---------- Permissions (doivent rester identiques à firestore.rules) ---------- */
const rang = (r: Role | null | undefined) => (r ? RANG[r] : 0);

export const peut = {
  ajouterPersonne: (r: Role | null) => rang(r) >= RANG.contributor,
  gererRelations: (r: Role | null) => rang(r) >= RANG.contributor,
  modifierPersonne: (r: Role | null, creePar: string | null, uid: string) =>
    rang(r) >= RANG.editor || (r === 'contributor' && creePar === uid),
  gererFamille: (r: Role | null) => rang(r) >= RANG.admin,
  supprimerFamille: (r: Role | null) => r === 'owner',
  /** Rôles qu'on peut attribuer : strictement inférieurs au sien, jamais « owner ». */
  rolesAttribuables: (r: Role | null): RoleInvitable[] =>
    (ROLES_ORDRE.filter((x) => x !== 'owner' && rang(x) < rang(r)) as RoleInvitable[]),
  /** On peut agir sur un membre si on est admin+ et strictement au-dessus de lui. */
  agirSurMembre: (moi: Role | null, cible: Role) => rang(moi) >= RANG.admin && rang(moi) > RANG[cible],
};
