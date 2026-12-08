import type { ApiErrorCode } from './contracts';

export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status = 0,
    public field?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Copy for guests, in Spanish, never a stack trace. */
  get friendly() {
    switch (this.code) {
      case 'network':
      case 'timeout':
        return 'No hemos podido conectar. Revisa tu conexión o llámanos.';
      case 'validation':
        return this.message;
      case 'conflict':
        return 'Esa hora acaba de llenarse. Prueba otra o llámanos.';
      case 'rate_limited':
        return 'Demasiados intentos seguidos. Espera un minuto.';
      case 'not_enabled':
        return 'Esta función todavía no está activa.';
      default:
        return 'Algo ha fallado de nuestro lado. Llámanos y lo resolvemos.';
    }
  }
}
