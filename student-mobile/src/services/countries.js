export const COUNTRIES = [
  { iso: 'IN', name: 'India', dialCode: '+91', minLen: 10, maxLen: 10, placeholder: 'Enter 10-digit mobile number' },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'QA', name: 'Qatar', dialCode: '+974', minLen: 8, maxLen: 8, placeholder: 'Enter 8-digit mobile number' },
  { iso: 'OM', name: 'Oman', dialCode: '+968', minLen: 8, maxLen: 8, placeholder: 'Enter 8-digit mobile number' },
  { iso: 'KW', name: 'Kuwait', dialCode: '+965', minLen: 8, maxLen: 8, placeholder: 'Enter 8-digit mobile number' },
  { iso: 'BH', name: 'Bahrain', dialCode: '+973', minLen: 8, maxLen: 8, placeholder: 'Enter 8-digit mobile number' },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', minLen: 8, maxLen: 8, placeholder: 'Enter 8-digit mobile number' },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', minLen: 9, maxLen: 10, placeholder: 'Enter 9–10 digit mobile number' },
  { iso: 'US', name: 'United States', dialCode: '+1', minLen: 10, maxLen: 10, placeholder: 'Enter 10-digit mobile number' },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', minLen: 10, maxLen: 10, placeholder: 'Enter 10-digit mobile number' },
  { iso: 'CA', name: 'Canada', dialCode: '+1', minLen: 10, maxLen: 10, placeholder: 'Enter 10-digit mobile number' },
  { iso: 'AU', name: 'Australia', dialCode: '+61', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64', minLen: 8, maxLen: 10, placeholder: 'Enter 8–10 digit mobile number' },
  { iso: 'DE', name: 'Germany', dialCode: '+49', minLen: 10, maxLen: 11, placeholder: 'Enter 10–11 digit mobile number' },
  { iso: 'FR', name: 'France', dialCode: '+33', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'IT', name: 'Italy', dialCode: '+39', minLen: 9, maxLen: 10, placeholder: 'Enter 9–10 digit mobile number' },
  { iso: 'ES', name: 'Spain', dialCode: '+34', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'JP', name: 'Japan', dialCode: '+81', minLen: 10, maxLen: 10, placeholder: 'Enter 10-digit mobile number' },
  { iso: 'KR', name: 'South Korea', dialCode: '+82', minLen: 9, maxLen: 10, placeholder: 'Enter 9–10 digit mobile number' },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
  { iso: 'NP', name: 'Nepal', dialCode: '+977', minLen: 10, maxLen: 10, placeholder: 'Enter 10-digit mobile number' },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', minLen: 10, maxLen: 10, placeholder: 'Enter 10-digit mobile number' },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', minLen: 9, maxLen: 9, placeholder: 'Enter 9-digit mobile number' },
];

export function getCountryByIso(iso = 'IN') {
  return COUNTRIES.find((c) => c.iso === iso) || COUNTRIES[0];
}

export function isValidPhoneForCountry(number, iso = 'IN') {
  const digits = String(number || '').replace(/\D/g, '');
  const country = getCountryByIso(iso);
  if (iso === 'IN') {
    return /^[6-9]\d{9}$/.test(digits);
  }
  return digits.length >= country.minLen && digits.length <= country.maxLen;
}