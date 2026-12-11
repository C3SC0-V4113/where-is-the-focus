import type { Locale } from '@/i18n/messages';

export interface ShopItem {
  name: string;
  description: string;
}

const items = {
  es: [
    { name: 'Mochila urbana 22 L', description: 'Impermeable, con bolsillo para portátil' },
    { name: 'Botella térmica 750 ml', description: 'Frío 24 h y calor 12 h' },
    { name: 'Chaqueta cortaviento', description: 'Se pliega en su propio bolsillo' },
    { name: 'Zapatillas de trail', description: 'Suela de alto agarre' },
    { name: 'Gorro de lana merino', description: 'Transpirable y sin picor' },
    { name: 'Linterna frontal', description: '400 lúmenes, carga USB-C' },
    { name: 'Calcetines técnicos', description: 'Refuerzo en talón y puntera' },
    { name: 'Saco de dormir −5 °C', description: 'Relleno sintético, 1,2 kg' },
    { name: 'Bastones plegables', description: 'Aluminio, tres tramos' },
    { name: 'Funda impermeable', description: 'Para mochilas de 20 a 35 L' },
  ],
  en: [
    { name: 'Urban backpack 22 L', description: 'Waterproof, with laptop pocket' },
    { name: 'Insulated bottle 750 ml', description: 'Cold 24 h, hot 12 h' },
    { name: 'Windbreaker jacket', description: 'Packs into its own pocket' },
    { name: 'Trail shoes', description: 'High-grip sole' },
    { name: 'Merino wool beanie', description: 'Breathable and itch-free' },
    { name: 'Headlamp', description: '400 lumens, USB-C charging' },
    { name: 'Technical socks', description: 'Reinforced heel and toe' },
    { name: 'Sleeping bag −5 °C', description: 'Synthetic fill, 1.2 kg' },
    { name: 'Folding trekking poles', description: 'Aluminum, three sections' },
    { name: 'Rain cover', description: 'For 20 to 35 L backpacks' },
  ],
} satisfies Record<Locale, readonly ShopItem[]>;

export function getShopItems(locale: Locale): readonly ShopItem[] {
  return items[locale];
}
