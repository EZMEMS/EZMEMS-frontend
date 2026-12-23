import dark from "../../../resources/brands/renolit/logo.renolit.dark.png";
import light from "../../../resources/brands/renolit/logo.renolit.light.png";
import type { Brand } from "../types";

export default { name: "Renolit", logo: { dark, light } } as const satisfies Brand;
