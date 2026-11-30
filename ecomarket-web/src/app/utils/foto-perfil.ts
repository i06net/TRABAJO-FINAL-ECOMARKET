const prefijo = 'ecomarket_foto_';

export function obtenerFotoPerfil(usuarioId: number): string | null {
  try {
    return localStorage.getItem(prefijo + usuarioId);
  } catch {
    return null;
  }
}

export function guardarFotoPerfil(usuarioId: number, foto: string): void {
  localStorage.setItem(prefijo + usuarioId, foto);
}

export function quitarFotoPerfil(usuarioId: number): void {
  localStorage.removeItem(prefijo + usuarioId);
}

export function reducirImagen(archivo: File, lado = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onerror = () => reject(new Error('lectura'));
    lector.onload = () => {
      const imagen = new Image();
      imagen.onerror = () => reject(new Error('imagen'));
      imagen.onload = () => {
        const lienzo = document.createElement('canvas');
        lienzo.width = lado;
        lienzo.height = lado;
        const contexto = lienzo.getContext('2d');
        if (!contexto) {
          reject(new Error('canvas'));
          return;
        }
        const corte = Math.min(imagen.width, imagen.height);
        const x = (imagen.width - corte) / 2;
        const y = (imagen.height - corte) / 2;
        contexto.drawImage(imagen, x, y, corte, corte, 0, 0, lado, lado);
        resolve(lienzo.toDataURL('image/jpeg', 0.85));
      };
      imagen.src = String(lector.result);
    };
    lector.readAsDataURL(archivo);
  });
}
