import { describe, expect, it } from "vitest";
import { buildWebsitePrompt } from "./website-prompt";

describe("website prompt business data", () => {
  it("uses the selected business contact, location and Google reputation", () => {
    const result = buildWebsitePrompt({
      name: "King & Queen Grill",
      category: "Restaurante",
      address: "R. Dom João de Castro 60, 2800-104 Almada, Portugal",
      phone: "920 453 680",
      website: null,
      rating: 4.8,
      reviews: 80,
    });

    expect(result).toContain("PROMPT DE CRIAÇÃO DE WEBSITE — King & Queen Grill");
    expect(result).toContain("• Localização: R. Dom João de Castro 60, 2800-104 Almada, Portugal");
    expect(result).toContain("• Telefone: 920 453 680");
    expect(result).toContain(
      "• Website atual: Não foi devolvido qualquer website pelo Google Places",
    );
    expect(result).toContain("• Avaliação Google: 4.8/5 (80 avaliações)");
  });

  it("replaces every business field when another lead is selected", () => {
    const result = buildWebsitePrompt({
      name: "Oficina do Vale",
      category: "Oficina",
      address: "Rua das Oficinas 12, Porto",
      phone: "220 123 456",
      website: "https://oficinadovale.example",
      rating: 4.2,
      reviews: 37,
    });

    expect(result).toContain("PROMPT DE CRIAÇÃO DE WEBSITE — Oficina do Vale");
    expect(result).toContain("• Categoria: Oficina");
    expect(result).toContain("• Localização: Rua das Oficinas 12, Porto");
    expect(result).toContain("• Telefone: 220 123 456");
    expect(result).toContain("• Website atual: https://oficinadovale.example");
    expect(result).toContain("• Avaliação Google: 4.2/5 (37 avaliações)");
    expect(result).not.toContain("King & Queen Grill");
  });

  it("asks to search Google Maps for missing information", () => {
    const result = buildWebsitePrompt({
      name: "Café X",
      mapsUrl: "https://maps.google.com/?cid=1",
      hours: [],
    });
    expect(result).toContain(
      "• Telefone: NÃO DISPONÍVEL — pesquisar no Google Maps (telefone): https://maps.google.com/?cid=1",
    );
    expect(result).toContain("pesquisar no Google Maps (horário de funcionamento)");
  });

  it("requires cinematic animations with accessible reduced-motion alternatives", () => {
    const result = buildWebsitePrompt({ name: "Restaurante Horizonte", category: "Restaurante" });

    expect(result).toContain("DIREÇÃO DE ANIMAÇÃO E EXPERIÊNCIA CINEMATOGRÁFICA");
    expect(result).toContain("GSAP com ScrollTrigger");
    expect(result).toContain("Lenis");
    expect(result).toContain("Framer Motion");
    expect(result).toContain("prefers-reduced-motion");
    expect(result).toContain("IMPLEMENTAÇÃO OBRIGATÓRIA");
    expect(result).not.toContain("Basilico");
  });

  it("adapts hero imagery to each business category", () => {
    const pizzeria = buildWebsitePrompt({ name: "Pizza Nostra", category: "Pizzaria" });
    const workshop = buildWebsitePrompt({ name: "Oficina do Vale", category: "Oficina" });

    expect(pizzeria).toContain("pizzas reais, ingredientes, forno ou ambiente da pizzaria");
    expect(workshop).toContain("veículos, reparações, equipamentos e instalações reais da oficina");
    expect(pizzeria).toContain("Numa pizzaria mostra pizzas");
    expect(workshop).not.toContain("pizzas reais, ingredientes, forno ou ambiente da pizzaria");
  });
});
