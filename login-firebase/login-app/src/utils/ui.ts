import { alertController, toastController } from '@ionic/vue';

export async function notifier(message: string, couleur: 'danger' | 'success' | 'medium' = 'danger'): Promise<void> {
  const t = await toastController.create({ message, color: couleur, duration: 3000, position: 'top' });
  await t.present();
}

/** Boîte de confirmation : renvoie true si l'utilisateur valide. */
export async function confirmer(titre: string, message: string, libelleOk = 'Confirmer'): Promise<boolean> {
  const alerte = await alertController.create({
    header: titre,
    message,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: libelleOk, role: 'confirm', cssClass: 'alerte-danger' },
    ],
  });
  await alerte.present();
  const { role } = await alerte.onDidDismiss();
  return role === 'confirm';
}

export function formaterDate(d: Date): string {
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}
