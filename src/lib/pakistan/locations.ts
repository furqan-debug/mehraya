export const PAKISTAN_PROVINCES = [
  "Punjab",
  "Sindh",
  "Islamabad Capital Territory",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Azad Jammu & Kashmir",
  "Gilgit-Baltistan",
] as const;

export type PakistanProvince = (typeof PAKISTAN_PROVINCES)[number];

export const PAKISTAN_CITIES_BY_PROVINCE: Record<PakistanProvince, readonly string[]> = {
  Punjab: [
    "Lahore",
    "Faisalabad",
    "Rawalpindi",
    "Gujranwala",
    "Multan",
    "Sialkot",
    "Bahawalpur",
    "Sargodha",
    "Sheikhupura",
    "Rahim Yar Khan",
    "Jhang",
    "Dera Ghazi Khan",
    "Gujrat",
    "Sahiwal",
    "Wah Cantonment",
    "Kasur",
    "Okara",
    "Chiniot",
    "Kamoke",
    "Hafizabad",
    "Sadiqabad",
    "Burewala",
    "Khanewal",
    "Muzaffargarh",
    "Mandi Bahauddin",
    "Jhelum",
    "Khanpur",
    "Pakpattan",
    "Vehari",
    "Chakwal",
    "Attock",
    "Mianwali",
    "Toba Tek Singh",
    "Narowal",
    "Murree",
    "Taxila",
  ],
  Sindh: [
    "Karachi",
    "Hyderabad",
    "Sukkur",
    "Larkana",
    "Nawabshah",
    "Mirpur Khas",
    "Jacobabad",
    "Shikarpur",
    "Khairpur",
    "Dadu",
    "Tando Adam",
    "Tando Allahyar",
    "Badin",
    "Thatta",
    "Jamshoro",
    "Kotri",
    "Ghotki",
    "Sanghar",
    "Umerkot",
  ],
  "Islamabad Capital Territory": ["Islamabad"],
  "Khyber Pakhtunkhwa": [
    "Peshawar",
    "Mardan",
    "Mingora",
    "Kohat",
    "Abbottabad",
    "Dera Ismail Khan",
    "Nowshera",
    "Charsadda",
    "Swabi",
    "Mansehra",
    "Haripur",
    "Bannu",
    "Chitral",
    "Timergara",
    "Karak",
    "Lakki Marwat",
    "Tank",
    "Swat",
  ],
  Balochistan: [
    "Quetta",
    "Turbat",
    "Khuzdar",
    "Hub",
    "Chaman",
    "Gwadar",
    "Sibi",
    "Zhob",
    "Loralai",
    "Dera Murad Jamali",
    "Mastung",
    "Kalat",
    "Pishin",
  ],
  "Azad Jammu & Kashmir": [
    "Muzaffarabad",
    "Mirpur",
    "Rawalakot",
    "Kotli",
    "Bhimber",
    "Bagh",
    "Pallandri",
  ],
  "Gilgit-Baltistan": [
    "Gilgit",
    "Skardu",
    "Chilas",
    "Hunza",
    "Ghizer",
    "Astore",
    "Khaplu",
  ],
};

export const MAJOR_METRO_CITIES = [
  "Lahore",
  "Karachi",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Gujranwala",
  "Sialkot",
  "Hyderabad",
  "Quetta",
] as const;

export function getCitiesForProvince(province: string): readonly string[] {
  return (
    PAKISTAN_CITIES_BY_PROVINCE[province as PakistanProvince] ?? []
  );
}

export function findProvinceForCity(city: string): PakistanProvince | null {
  const normalized = city.trim().toLowerCase();
  for (const province of PAKISTAN_PROVINCES) {
    if (
      PAKISTAN_CITIES_BY_PROVINCE[province].some(
        (c) => c.toLowerCase() === normalized
      )
    ) {
      return province;
    }
  }
  return null;
}
