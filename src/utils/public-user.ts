export function toPublicUser(user: { id: string; nome: string; email: string; demo: boolean }) {
  return { id: user.id, nome: user.nome, email: user.email, demo: user.demo };
}
