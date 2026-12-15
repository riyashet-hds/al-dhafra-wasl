// Four sample cooperative members. Names and numbers are placeholders for the pilot;
// Phones come from env (MEMBER_PHONE_1..4) or /admin; otherwise dummy demo numbers +97150000000N,
// whose WhatsApp messages appear on the simulated phones at /phones.
export interface Member {
  id: string;
  nameEn: string;
  nameAr: string;
  productEn: string;
  productAr: string;
  phone: string; // E.164, e.g. +9715XXXXXXXX
  stockBoxes: number;
  seasonEarningsAed: number;
}

export const SEED_MEMBERS: Member[] = [
  { id: "m1", nameEn: "Umm Saeed Dates", nameAr: "تمور أم سعيد", productEn: "Khalas and Fard dates", productAr: "تمور خلاص وفرض", phone: "", stockBoxes: 300, seasonEarningsAed: 4200 },
  { id: "m2", nameEn: "Bin Hamad Farm", nameAr: "مزرعة بن حمد", productEn: "Date paste and dibs", productAr: "معجون التمر والدبس", phone: "", stockBoxes: 200, seasonEarningsAed: 6800 },
  { id: "m3", nameEn: "Bint Khalifa Sadu", nameAr: "سدو بنت خليفة", productEn: "Handwoven Sadu and bakhoor", productAr: "سدو منسوج يدوياً وبخور", phone: "", stockBoxes: 150, seasonEarningsAed: 3100 },
  { id: "m4", nameEn: "Al Qasr Honey", nameAr: "عسل القصر", productEn: "Sidr honey", productAr: "عسل السدر", phone: "", stockBoxes: 50, seasonEarningsAed: 1500 },
];

export function seedMembersWithEnvPhones(): Member[] {
  return SEED_MEMBERS.map((m, i) => ({ ...m, phone: process.env[`MEMBER_PHONE_${i + 1}`] || `+97150000000${i + 1}` }));
}
