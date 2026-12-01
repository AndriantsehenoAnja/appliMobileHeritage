import { Camera, CameraDirection } from '@capacitor/camera';
import { actionSheetController } from '@ionic/vue';
import { cameraOutline, imagesOutline } from 'ionicons/icons';
import { reduireImage } from '@/utils/image';
import { notifier } from '@/utils/ui';

interface Options {
  largeur: number;
  hauteur: number;
  qualite?: number;
  /** Caméra frontale par défaut (autoportrait). Ignoré par les appareils qui ne le gèrent pas. */
  avant?: boolean;
}

/** Annulation par l'utilisateur : codes natifs OS-PLUG-CAMR-0006 (photo) / 0020 (galerie), ou message web. */
function estAnnulation(e: unknown): boolean {
  const { code = '', message = '' } = (e ?? {}) as { code?: string; message?: string };
  return code === 'OS-PLUG-CAMR-0006' || code === 'OS-PLUG-CAMR-0020' || /cancel|annul/i.test(message);
}

async function versFichier(webPath: string, miniature?: string): Promise<File> {
  // Sur le web, `thumbnail` contient l'image complète si webPath n'est pas lisible
  const source = webPath || (miniature ? `data:image/jpeg;base64,${miniature}` : '');
  const blob = await (await fetch(source)).blob();
  return new File([blob], 'photo.jpg', { type: blob.type || 'image/jpeg' });
}

/** Menu « Prendre une photo / Galerie » puis image recadrée et réduite (data URL JPEG), ou null si annulé. */
export async function choisirImage({ largeur, hauteur, qualite = 0.8, avant = false }: Options): Promise<string | null> {
  const menu = await actionSheetController.create({
    header: 'Photo',
    buttons: [
      { text: 'Prendre une photo', icon: cameraOutline, data: 'camera' },
      { text: 'Choisir dans la galerie', icon: imagesOutline, data: 'galerie' },
      { text: 'Annuler', role: 'cancel' },
    ],
  });
  await menu.present();
  const { data: choix } = await menu.onDidDismiss<'camera' | 'galerie'>();
  if (!choix) return null;

  try {
    // Valeurs raisonnables : l'image finale est de toute façon recadrée en largeur × hauteur
    const reglages = { quality: 70, targetWidth: 1024, targetHeight: 1024, correctOrientation: true };
    const media = choix === 'camera'
      ? await Camera.takePhoto({ ...reglages, ...(avant ? { cameraDirection: CameraDirection.Front } : {}) })
      : (await Camera.chooseFromGallery(reglages)).results[0];
    if (!media) return null;
    return await reduireImage(await versFichier(media.webPath, media.thumbnail), largeur, hauteur, qualite);
  } catch (e) {
    if (!estAnnulation(e)) {
      console.error(e);
      await notifier("Impossible d'obtenir la photo (autorisation caméra refusée ou image illisible).");
    }
    return null;
  }
}
