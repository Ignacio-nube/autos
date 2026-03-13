// Logos de marcas desde AutoCosmos CDN
// Patrón: https://acroadtrip.blob.core.windows.net/marcas-img/{slug}/small.png

const BRAND_SLUG_MAP: Record<string, string> = {
  'Agrale': 'agrale',
  'Alfa Romeo': 'alfa-romeo',
  'Audi': 'audi',
  'BAIC': 'baic',
  'BMW': 'bmw',
  'BYD': 'byd',
  'Changan': 'changan',
  'Chery': 'chery',
  'Chevrolet': 'chevrolet',
  'Citroën': 'citroen',
  'Citroen': 'citroen',
  'DFSK': 'dfsk',
  'Dodge': 'dodge',
  'DS': 'ds',
  'Fiat': 'fiat',
  'Ford': 'ford',
  'Foton': 'foton',
  'Geely': 'geely',
  'Haval': 'haval',
  'Honda': 'honda',
  'Hyundai': 'hyundai',
  'IVECO': 'iveco',
  'JAC': 'jac',
  'Jeep': 'jeep',
  'Kia': 'kia',
  'Lexus': 'lexus',
  'Maserati': 'maserati',
  'Mazda': 'mazda',
  'Mercedes-Benz': 'mercedes-benz',
  'Mercedes': 'mercedes-benz',
  'Mini': 'mini',
  'Mitsubishi': 'mitsubishi',
  'Nissan': 'nissan',
  'Peugeot': 'peugeot',
  'RAM': 'ram',
  'Ram': 'ram',
  'Renault': 'renault',
  'Subaru': 'subaru',
  'Suzuki': 'suzuki',
  'Toyota': 'toyota',
  'Volkswagen': 'volkswagen',
  'VW': 'volkswagen',
  'Volvo': 'volvo',
  'Land Rover': 'land-rover',
  'New Holland': 'new-holland',
  'Pauny': 'pauny',
  'Zanella': 'zanella',
}

const CDN_BASE = 'https://acroadtrip.blob.core.windows.net/marcas-img'

export function getBrandLogoUrl(brand: string | null | undefined): string | null {
  if (!brand) return null
  // Buscar match exacto primero
  const slug = BRAND_SLUG_MAP[brand]
  if (slug) return `${CDN_BASE}/${slug}/small.png`
  // Fallback: normalizar nombre
  const normalized = brand.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
  return `${CDN_BASE}/${normalized}/small.png`
}

export const BRANDS_WITH_LOGOS = Object.keys(BRAND_SLUG_MAP)
