import type { CSSProperties } from "react";
import type { PaletteId } from "./types";

export interface Palette {
  id: PaletteId;
  label: string;
  /** Cor usada no seletor (pode diferir do tom principal em neutros). */
  swatch: string;
  dark: boolean;
  primary: string;
  primaryInk: string;
  /** Cor para textos, ícones e destaques (contraste garantido sobre o fundo). */
  accent: string;
  deep: string;
  soft: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
}

const LIGHT = {
  bg: "#FFFFFF",
  surface: "#F6F5F2",
  ink: "#111114",
  muted: "#5C5C67",
  line: "rgba(17,17,20,0.09)",
};

export const PALETTES: Palette[] = [
  { id: "vermelho", label: "Vermelho", swatch: "#DC2626", dark: false, primary: "#DC2626", primaryInk: "#FFFFFF", accent: "#DC2626", deep: "#B91C1C", soft: "#FDE8E8", ...LIGHT },
  { id: "azul", label: "Azul", swatch: "#2563EB", dark: false, primary: "#2563EB", primaryInk: "#FFFFFF", accent: "#2563EB", deep: "#1D4ED8", soft: "#E3EDFD", ...LIGHT },
  { id: "amarelo", label: "Amarelo", swatch: "#F2C10E", dark: false, primary: "#F2C10E", primaryInk: "#1C1600", accent: "#B88900", deep: "#D4A70A", soft: "#FDF4CF", ...LIGHT },
  { id: "laranja", label: "Laranja", swatch: "#F0601E", dark: false, primary: "#F0601E", primaryInk: "#FFFFFF", accent: "#E8551A", deep: "#D44D12", soft: "#FEE8DC", ...LIGHT },
  { id: "roxo", label: "Roxo", swatch: "#7C3AED", dark: false, primary: "#7C3AED", primaryInk: "#FFFFFF", accent: "#7C3AED", deep: "#6D28D9", soft: "#EEE5FE", ...LIGHT },
  {
    id: "preto",
    label: "Preto",
    swatch: "#0B0B0C",
    dark: true,
    primary: "#F4F4F0",
    primaryInk: "#0B0B0C",
    accent: "#F4F4F0",
    deep: "#D9D9D3",
    soft: "#1C1C1F",
    bg: "#0B0B0C",
    surface: "#141416",
    ink: "#F4F4F0",
    muted: "#9C9CA5",
    line: "rgba(255,255,255,0.12)",
  },
  { id: "branco", label: "Branco", swatch: "#FFFFFF", dark: false, primary: "#FFFFFF", primaryInk: "#111114", accent: "#111114", deep: "#EDEDEA", soft: "#F2F2EF", ...LIGHT },
  { id: "off-white", label: "Off-white", swatch: "#F1EBE1", dark: false, primary: "#EFE7DA", primaryInk: "#2A241D", accent: "#9A7650", deep: "#E1D6C4", soft: "#F6F1E9", bg: "#FFFCF7", surface: "#F5EFE6", ink: "#221D17", muted: "#6B6156", line: "rgba(34,29,23,0.1)" },
  { id: "marrom", label: "Marrom", swatch: "#7A4A2B", dark: false, primary: "#7A4A2B", primaryInk: "#FFF8F2", accent: "#7A4A2B", deep: "#61371D", soft: "#F3E9DF", ...LIGHT },
];

export const paletteById = (id: PaletteId | null | undefined): Palette =>
  PALETTES.find(p => p.id === id) ?? PALETTES[0];

export function paletteVars(p: Palette): CSSProperties {
  return {
    "--p": p.primary,
    "--p-ink": p.primaryInk,
    "--p-txt": p.accent,
    "--p-deep": p.deep,
    "--p-soft": p.soft,
    "--d-bg": p.bg,
    "--d-surface": p.surface,
    "--d-ink": p.ink,
    "--d-muted": p.muted,
    "--d-line": p.line,
    color: p.ink,
    background: p.bg,
  } as CSSProperties;
}

export const isPaletteId = (v: string | null | undefined): v is PaletteId =>
  !!v && PALETTES.some(p => p.id === v);
