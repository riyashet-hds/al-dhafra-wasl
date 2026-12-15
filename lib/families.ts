// Profiles for the four sample families on the /families page. They are illustrative pilot profiles, not real people.
export type Craft = "dates" | "paste" | "sadu" | "honey";

export interface FamilyProfile {
  memberId: string;
  craft: Craft;
  /** Photo in public/img (AI-generated illustration, no real person). */
  photo: string;
  placeEn: string;
  placeAr: string;
  taglineEn: string;
  taglineAr: string;
  storyEn: string;
  storyAr: string;
  inBoxes: string[]; // tier ids
  makesEn: string[];
  makesAr: string[];
}

export const FAMILIES: FamilyProfile[] = [
  {
    memberId: "m1", photo: "/img/m1-dates.webp", craft: "dates", placeEn: "Liwa oasis", placeAr: "واحة ليوا",
    taglineEn: "Khalas and Fard dates from a family grove",
    taglineAr: "تمور خلاص وفرض من بستان العائلة",
    storyEn: "Three generations have tended the same palm grove at the edge of the Liwa dunes. The harvest is picked by hand in late summer, sorted at home, and packed for the boxes in 500 g trays.",
    storyAr: "ثلاثة أجيال اعتنت بالبستان نفسه على أطراف كثبان ليوا. يُقطف التمر يدوياً في آخر الصيف، ويُفرز في البيت، ويُعبأ للعلب.",
    inBoxes: ["essential", "signature", "heritage"],
    makesEn: ["Khalas and Fard dates", "Premium sorted dates"],
    makesAr: ["تمور خلاص وفرض", "تمور فاخرة مفروزة"],
  },
  {
    memberId: "m2", photo: "/img/m2-paste.webp", craft: "paste", placeEn: "Ghayathi", placeAr: "غياثي",
    taglineEn: "Date paste and dibs, cooked the old way",
    taglineAr: "معجون التمر والدبس على الطريقة القديمة",
    storyEn: "The farm presses the dates that are too soft to sell whole and slow-cooks them into paste and dibs, the dark date syrup served with bread and coffee. Nothing from the harvest goes to waste.",
    storyAr: "تعصر المزرعة التمر الطري وتطبخه ببطء ليصبح معجوناً ودبساً يُقدَّم مع الخبز والقهوة. لا يضيع شيء من المحصول.",
    inBoxes: ["signature"],
    makesEn: ["Date paste", "Dibs (date syrup)"],
    makesAr: ["معجون التمر", "الدبس"],
  },
  {
    memberId: "m3", photo: "/img/m3-sadu.webp", craft: "sadu", placeEn: "Madinat Zayed", placeAr: "مدينة زايد",
    taglineEn: "Sadu woven on a ground loom, and home-made bakhoor",
    taglineAr: "سدو منسوج على النول الأرضي، وبخور من البيت",
    storyEn: "Sadu is Bedouin weaving: goat and sheep wool, dyed and woven on a ground loom into bands of red, black and white with triangles and diamonds. Each Heritage box carries a small woven piece, and the bakhoor is blended at home.",
    storyAr: "السدو نسيج بدوي من صوف الماعز والغنم، يُصبغ ويُنسج على النول الأرضي بخطوط حمراء وسوداء وبيضاء. في كل علبة تراثية قطعة منسوجة، والبخور يُخلط في البيت.",
    inBoxes: ["signature", "heritage"],
    makesEn: ["Handwoven Sadu pieces", "Sadu box wraps", "Bakhoor"],
    makesAr: ["قطع سدو منسوجة يدوياً", "أغلفة سدو للعلب", "بخور"],
  },
  {
    memberId: "m4", photo: "/img/m4-honey.webp", craft: "honey", placeEn: "Al Dhafra desert", placeAr: "صحراء الظفرة",
    taglineEn: "Sidr honey from hives among the desert trees",
    taglineAr: "عسل السدر من خلايا بين أشجار الصحراء",
    storyEn: "A small apiary moves its hives to the Sidr trees when they flower. The honey is thick and amber, harvested in small batches, which is why this family has the least stock and the most to gain from steady orders.",
    storyAr: "منحل صغير ينقل خلاياه إلى أشجار السدر وقت الإزهار. العسل كثيف وكهرماني يُجنى بكميات صغيرة.",
    inBoxes: ["heritage"],
    makesEn: ["Sidr honey"],
    makesAr: ["عسل السدر"],
  },
];
