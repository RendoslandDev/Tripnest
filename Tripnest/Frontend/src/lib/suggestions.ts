/**
 * Shared suggestion lists for free-text fields.
 *
 * One source so the listing form and the tenant profile can't drift apart. These SUGGEST
 * rather than constrain — every field using them stays free text, because no list can
 * enumerate every town, job or language in Ghana.
 */

export const GHANA_LOCATIONS = [
  'Accra, Greater Accra',
  'East Legon, Accra',
  'Osu, Accra',
  'Spintex, Accra',
  'Madina, Accra',
  'Adenta, Accra',
  'Tema, Greater Accra',
  'Kasoa, Central Region',
  'Kumasi, Ashanti',
  'Tarkwa, Western Region',
  'Takoradi, Western Region',
  'Cape Coast, Central Region',
  'Tamale, Northern Region',
  'Ho, Volta Region',
  'Koforidua, Eastern Region',
  'Sunyani, Bono Region',
  'Wa, Upper West Region',
  'Bolgatanga, Upper East Region',
];

/** Languages commonly spoken in Ghana. Ordered roughly by number of speakers. */
export const GHANA_LANGUAGES = [
  'English',
  'Twi',
  'Fante',
  'Ga',
  'Ewe',
  'Dagbani',
  'Hausa',
  'Nzema',
  'Dagaare',
  'Gonja',
  'Kasem',
  'French',
];

export const OCCUPATIONS = [
  'Student',
  'Teacher',
  'Lecturer',
  'Nurse',
  'Doctor',
  'Engineer',
  'Software developer',
  'Accountant',
  'Banker',
  'Trader',
  'Entrepreneur',
  'Civil servant',
  'Driver',
  'Farmer',
  'Miner',
  'Electrician',
  'Plumber',
  'Seamstress / Tailor',
  'Hairdresser',
  'Security officer',
  'Retired',
  'Unemployed',
];
