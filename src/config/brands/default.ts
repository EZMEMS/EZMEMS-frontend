import dark from "../../../resources/brands/default/dark/emLogoForDarkBg.png";
import light from "../../../resources/brands/default/light/emLogoForLightBg.png";
import type { Brand } from "../types";

export default { name: "EZMEMS", logo: { dark, light } } as const satisfies Brand;
