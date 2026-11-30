export interface AlergenoRequestIa {
  alergenoId: number;
  relacion: 'contiene' | 'puede_contener';
}

/** Reduce una foto a JPEG de como maximo `lado` px para enviarla a la IA sin exceder el limite. */
export function reducirFotoEtiqueta(archivo: File, lado = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onerror = () => reject(new Error('lectura'));
    lector.onload = () => {
      const imagen = new Image();
      imagen.onerror = () => reject(new Error('imagen'));
      imagen.onload = () => {
        const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.round(imagen.width * escala);
        lienzo.height = Math.round(imagen.height * escala);
        const contexto = lienzo.getContext('2d');
        if (!contexto) {
          reject(new Error('canvas'));
          return;
        }
        contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        resolve(lienzo.toDataURL('image/jpeg', 0.85));
      };
      imagen.src = String(lector.result);
    };
    lector.readAsDataURL(archivo);
  });
}
