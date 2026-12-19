import { COOKIE_NAME } from "@shared/const";
import { siteContentSchema, type SiteContent } from "@shared/siteContent";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  createPurchase,
  getPurchaseById,
  getPurchasesByUser,
  isPurchaseOwner,
  updatePurchase,
} from "./db";

const paletteIds = ["vermelho", "azul", "amarelo", "laranja", "roxo", "preto", "branco", "off-white", "marrom"] as const;
const paletteSchema = z.enum(paletteIds);
const whatsappSchema = z.string().regex(/^\d{10,15}$/, "Informe um WhatsApp com DDD (só números)");

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  sites: router({
    /** Lista os sites da conta logada (painel). */
    mine: protectedProcedure.query(async ({ ctx }) => {
      return getPurchasesByUser(ctx.user.id);
    }),

    /** Dados públicos para renderizar o site em /s/:id. */
    get: publicProcedure.input(z.object({ id: z.string().min(4).max(32) })).query(async ({ input, ctx }) => {
      const purchase = await getPurchaseById(input.id);
      if (!purchase) throw new TRPCError({ code: "NOT_FOUND", message: "Site não encontrado" });
      return {
        id: purchase.id,
        nicheSlug: purchase.nicheSlug,
        palette: purchase.palette,
        whatsapp: purchase.whatsapp,
        content: (purchase.content ?? {}) as SiteContent,
        status: purchase.status,
        createdAt: purchase.createdAt,
        updatedAt: purchase.updatedAt,
        isOwner: isPurchaseOwner(purchase, ctx.user?.id),
      };
    }),

    /** Cria um novo site após a compra (a conta logada passa a ser dona). */
    create: protectedProcedure
      .input(z.object({ nicheSlug: z.string().min(2).max(80), palette: paletteSchema, whatsapp: whatsappSchema }))
      .mutation(async ({ input, ctx }) => {
        const id = nanoid(12);
        // Pagamento: por enquanto a compra é registrada como paga no checkout
        // externo configurável (client/src/config.ts). Ao integrar um gateway,
        // trocar por "pendente" e marcar "pago" no webhook.
        await createPurchase({
          id,
          userId: ctx.user.id,
          nicheSlug: input.nicheSlug,
          palette: input.palette,
          whatsapp: input.whatsapp,
          content: {},
          status: "pago",
        });
        return { id };
      }),

    /** Atualiza o site — apenas para a conta que comprou. */
    update: protectedProcedure
      .input(
        z.object({
          id: z.string().min(4).max(32),
          palette: paletteSchema,
          whatsapp: whatsappSchema,
          content: siteContentSchema,
        }),
      )
      .mutation(async ({ input, ctx }) => {
        const purchase = await getPurchaseById(input.id);
        if (!purchase) throw new TRPCError({ code: "NOT_FOUND", message: "Site não encontrado" });
        if (!isPurchaseOwner(purchase, ctx.user.id)) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Somente o dono deste site pode editá-lo" });
        }
        await updatePurchase(purchase.id, {
          palette: input.palette,
          whatsapp: input.whatsapp,
          content: input.content,
        });
        return { ok: true } as const;
      }),
  }),
});

export type AppRouter = typeof appRouter;
