import type { WeightOption } from '../types.ts';

export const WEIGHT_KG_MAP: Record<WeightOption, number> = {
  '500g': 0.5,
  '1kg': 1,
  '2kg': 2,
  '5kg': 5,
};

export function getWeightUnitPrice(pricePerKg: number, weight: WeightOption): number {
  const kg = WEIGHT_KG_MAP[weight] ?? 1;
  // Slight bulk savings on 2kg (3%) and 5kg (6%)
  const multiplier = weight === '5kg' ? 0.94 : weight === '2kg' ? 0.97 : 1;
  return Math.round((pricePerKg * kg * multiplier) / 10) * 10;
}

export function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export const PAKISTAN_PROVINCES = [
  'Balochistan',
  'Sindh',
  'Punjab',
  'Khyber Pakhtunkhwa',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Kashmir',
] as const;

export const POPULAR_CITIES_BY_PROVINCE: Record<string, string[]> = {
  Balochistan: ['Turbat', 'Kech (Nearby)', 'Gwadar', 'Panjgur', 'Quetta', 'Khuzdar', 'Hub', 'Pasni'],
  Sindh: ['Karachi', 'Hyderabad', 'Sukkur', 'Larkana', 'Mirpurkhas'],
  Punjab: ['Lahore', 'Rawalpindi', 'Faisalabad', 'Multan', 'Gujranwala', 'Sialkot', 'Bahawalpur'],
  'Khyber Pakhtunkhwa': ['Peshawar', 'Abbottabad', 'Mardan', 'Swat'],
  'Islamabad Capital Territory': ['Islamabad'],
  'Gilgit-Baltistan': ['Gilgit', 'Skardu'],
  'Azad Kashmir': ['Muzaffarabad', 'Mirpur'],
};

export function calculateDeliveryFee(
  city: string,
  province: string,
  totalWeightKg: number,
  subtotal: number
): number {
  const normalizedCity = city.trim().toLowerCase();
  const normalizedProvince = province.trim().toLowerCase();

  // Phase 1: Turbat & District Kech local delivery
  if (normalizedCity.includes('turbat') || normalizedCity.includes('kech')) {
    if (subtotal >= 5000) return 0;
    return 150;
  }

  // Nationwide free shipping threshold
  if (subtotal >= 10000) return 0;

  const extraKg = Math.max(0, Math.ceil(totalWeightKg - 2));

  // Phase 2: Rest of Balochistan
  if (normalizedProvince === 'balochistan') {
    return 280 + extraKg * 60;
  }

  // Remote northern areas
  if (
    normalizedProvince.includes('gilgit') ||
    normalizedProvince.includes('azad kashmir')
  ) {
    return 450 + extraKg * 100;
  }

  // Nationwide major provinces (Sindh, Punjab, KPK, ICT)
  return 350 + extraKg * 80;
}
