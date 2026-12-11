import { describe, expect, it } from 'vitest';

import { getShopItems } from '@/lib/focus/shop-items';

describe('Lab 3 shop items', () => {
  it('provides the ten Spanish products in artifact order', () => {
    expect(getShopItems('es').map(({ name }) => name)).toEqual([
      'Mochila urbana 22 L',
      'Botella térmica 750 ml',
      'Chaqueta cortaviento',
      'Zapatillas de trail',
      'Gorro de lana merino',
      'Linterna frontal',
      'Calcetines técnicos',
      'Saco de dormir −5 °C',
      'Bastones plegables',
      'Funda impermeable',
    ]);
  });

  it('provides the ten English products in artifact order', () => {
    expect(getShopItems('en').map(({ name }) => name)).toEqual([
      'Urban backpack 22 L',
      'Insulated bottle 750 ml',
      'Windbreaker jacket',
      'Trail shoes',
      'Merino wool beanie',
      'Headlamp',
      'Technical socks',
      'Sleeping bag −5 °C',
      'Folding trekking poles',
      'Rain cover',
    ]);
  });

  it('keeps each product description translated with its name', () => {
    expect(getShopItems('es')[0]).toEqual({
      name: 'Mochila urbana 22 L',
      description: 'Impermeable, con bolsillo para portátil',
    });
    expect(getShopItems('en')[0]).toEqual({
      name: 'Urban backpack 22 L',
      description: 'Waterproof, with laptop pocket',
    });
  });
});
