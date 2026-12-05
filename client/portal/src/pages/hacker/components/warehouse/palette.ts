import type { CSSProperties } from "react";


export const C = {
  maroon: "#6B0000",
  maroonDark: "#4A0000",
  maroonLight: "#8E1A12",
  gold: "#F0A500",
  goldDark: "#C98200",
  goldDeep: "#A86C00",
  goldLight: "#FFD97A",
  cream: "#FBF4E8",
  creamDark: "#EADBBF",
  white: "#FFFDF8",
  teal: "#2F6F6B",
  tealDark: "#1F4F4C",
  tealLight: "#7FB5AF",
  glass: "#CFE4E1",
  wood: "#DDA868",
  woodMid: "#C08443",
  woodDark: "#8A5A2B",
  steel: "#8E98A6",
  steelLight: "#C3CAD3",
  steelDark: "#5D6673",
  tire: "#2E2A2A",
  orange: "#EE6A2C",
  brick: "#B4502F",
  brickDark: "#8C3A20",
  concrete: "#B9B2A6",
  concreteDark: "#958D80",
  sand: "#E6D2AE",
  sandDark: "#CDB487",
  dirt: "#6A5232",
  dirtDark: "#3D301C",
  ink: "#2A0A05",
} as const;

export type IlloProps = { className?: string; style?: CSSProperties };
