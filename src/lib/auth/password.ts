import "server-only";

import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

/** Hash válido de una contraseña ficticia: se compara cuando el usuario no existe, para que
 * la respuesta tarde lo mismo y no revele qué correos están registrados. */
const DUMMY_HASH = "$2b$12$kvASm87YXqPNAtMGNxMo6.IGoMcsnSEnKcycUkY9IOL.CSjM4j/jK";

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function verifyPassword(password: string, hash: string | null | undefined) {
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}
