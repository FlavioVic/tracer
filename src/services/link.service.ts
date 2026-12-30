import { AppError, NotFoundError } from "../errors/app-error";
import { linkRepository } from "../repositories/link.repository";
import type { CreateLinkDto } from "../schemas/link.schema";
import { generateSlug } from "../utils/slug";

const MAX_SLUG_ATTEMPTS = 5;

function toPublicLink(link: {
  id: string;
  slug: string;
  urlOriginal: string;
  ativo: boolean;
  expiraEm: Date | null;
  createdAt: Date;
}) {
  return {
    id: link.id,
    slug: link.slug,
    urlOriginal: link.urlOriginal,
    ativo: link.ativo,
    expiraEm: link.expiraEm,
    createdAt: link.createdAt,
  };
}

/** O Postgres barrou um slug repetido (constraint @unique), ver decisão #16. */
function isSlugConflict(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const e = err as { code?: unknown; meta?: { target?: unknown } };
  if (e.code !== "P2002") return false;
  const target = e.meta?.target;
  // Sem target informado, trata como conflito de slug: é a única coluna única de Link.
  return target === undefined || (Array.isArray(target) ? target.includes("slug") : String(target).includes("slug"));
}

export const linkService = {
  /**
   * Gera um slug e grava. Duas camadas contra colisão: a consulta prévia evita
   * o caso comum, e se dois requests simultâneos sortearem o mesmo slug, a
   * constraint única do banco barra o segundo e ele tenta outro slug em vez de
   * devolver 500.
   */
  async create(userId: string, dto: CreateLinkDto) {
    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
      const slug = generateSlug();
      const existing = await linkRepository.findBySlug(slug);
      if (existing) continue;

      try {
        const link = await linkRepository.create({
          userId,
          slug,
          urlOriginal: dto.urlOriginal,
          expiraEm: dto.expiraEm,
        });
        return toPublicLink(link);
      } catch (err) {
        if (isSlugConflict(err)) continue;
        throw err;
      }
    }
    throw new AppError("Não foi possível gerar um slug único, tente novamente", 503);
  },

  async listByUser(userId: string) {
    const links = await linkRepository.findManyByUserId(userId);
    return links.map((link) => ({
      ...toPublicLink(link),
      totalCliques: link._count.clicks,
    }));
  },

  async deactivate(userId: string, linkId: string) {
    const link = await linkRepository.findByIdForUser(linkId, userId);
    if (!link) {
      throw new NotFoundError("Link não encontrado");
    }
    const updated = await linkRepository.deactivate(link.id);
    return toPublicLink(updated);
  },

  async findRedirectTarget(slug: string) {
    const link = await linkRepository.findBySlug(slug);
    const expirado = link?.expiraEm ? link.expiraEm.getTime() < Date.now() : false;

    if (!link || !link.ativo || expirado) {
      throw new NotFoundError("Link não encontrado ou indisponível");
    }

    return link;
  },
};
