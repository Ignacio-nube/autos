export const FUEL_TYPES = ['Nafta', 'Diésel', 'GNC', 'Eléctrico', 'Híbrido'] as const
export const TRANSMISSIONS = ['Manual', 'Automática'] as const
export const CURRENCIES = ['ARS', 'USD'] as const
export const SORT_OPTIONS = [
  { value: 'recent', label: 'Más recientes' },
  { value: 'price_asc', label: 'Menor precio' },
  { value: 'price_desc', label: 'Mayor precio' },
  { value: 'year_desc', label: 'Más nuevos' },
  { value: 'year_asc', label: 'Más antiguos' },
  { value: 'mileage_asc', label: 'Menos kilómetros' },
] as const

export const SOURCE_COLORS: Record<string, string> = {
  mercadolibre: '#FFE600',
  deruedas: '#E53935',
  autocosmos: '#1565C0',
  loxautos: '#FF6F00',
  autostyle: '#2E7D32',
  lineup: '#6A1B9A',
}

export const POPULAR_BRANDS = [
  'Toyota', 'Volkswagen', 'Ford', 'Chevrolet', 'Fiat',
  'Renault', 'Peugeot', 'Honda', 'Citroën', 'Jeep',
  'Nissan', 'Hyundai', 'BMW', 'Mercedes-Benz', 'Audi',
]

export const PER_PAGE = 24
