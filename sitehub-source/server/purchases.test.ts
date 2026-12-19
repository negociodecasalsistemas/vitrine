import { describe, expect, it } from "vitest";
import { isPurchaseOwner } from "./db";
import { applySiteContent, siteContentSchema } from "../shared/siteContent";

const base = {
  brand: { name: "Corte Amargo", slogan: "Seu estilo" },
  hero: { title: "Tradição", highlight: "atitude", subtitle: "Sub", cta: "Reservar" },
  contact: { city: "BH", address: "Rua 1", hours: "10h" },
  image: "img-a",
  gallery: ["g1", "g2"],
  services: [{ icon: "scissors", title: "Corte", desc: "d", meta: "R$ 55" }],
};

describe("permissões do painel", () => {
  it("somente a conta que comprou é dona", () => {
    expect(isPurchaseOwner({ userId: 7 }, 7)).toBe(true);
    expect(isPurchaseOwner({ userId: 7 }, 8)).toBe(false);
    expect(isPurchaseOwner({ userId: 7 }, null)).toBe(false);
    expect(isPurchaseOwner({ userId: 7 }, undefined)).toBe(false);
  });
});

describe("personalizações do comprador", () => {
  it("mantém o modelo original sem personalizações", () => {
    expect(applySiteContent(base, null)).toBe(base);
    expect(applySiteContent(base, {})).toEqual(base);
  });

  it("aplica marca, hero, contato, imagem e portfólio", () => {
    const out = applySiteContent(base, {
      brandName: "Barbearia Zé",
      heroTitle: "Novo título",
      city: "SP",
      heroImage: "https://cdn/img.jpg",
      portfolio: ["p1", "p2"],
      services: [{ title: "Corte novo", desc: "x" }],
    });
    expect(out.brand.name).toBe("Barbearia Zé");
    expect(out.brand.slogan).toBe("Seu estilo");
    expect(out.hero.title).toBe("Novo título");
    expect(out.contact.city).toBe("SP");
    expect(out.image).toBe("https://cdn/img.jpg");
    expect(out.portfolio).toEqual(["p1", "p2"]);
    expect(out.services[0]).toEqual({ icon: "scissors", title: "Corte novo", desc: "x", meta: undefined });
  });

  it("valida o conteúdo enviado pelo painel", () => {
    expect(siteContentSchema.safeParse({ whatsapp: "1199" }).success).toBe(false);
    expect(siteContentSchema.safeParse({ whatsapp: "5511999887766" }).success).toBe(true);
    expect(siteContentSchema.safeParse({ portfolio: new Array(13).fill("x") }).success).toBe(false);
  });
});
