/** Recadre (cover) et réduit une image, renvoyée en data URL JPEG. */
export function reduireImage(fichier: File, largeur: number, hauteur: number, qualite = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = largeur;
      canvas.height = hauteur;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('canvas indisponible'));
      const echelle = Math.max(largeur / img.width, hauteur / img.height);
      const w = largeur / echelle;
      const h = hauteur / echelle;
      ctx.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, largeur, hauteur);
      resolve(canvas.toDataURL('image/jpeg', qualite));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image illisible'));
    };
    img.src = url;
  });
}
