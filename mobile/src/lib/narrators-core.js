// Narrators: wording, ruling groups, generations and book codes (Ibn Hajar, Taqrib al-Tahdhib via OpenITI, CC BY-NC-SA 4.0).
// Shared by the website and the phone app (the app keeps a copy; a test makes sure the two stay identical).
export const L10N = {
  en: {
    title: 'Narrators', lead: 'Biographies and reliability rulings of 8,800+ hadith narrators from Ibn Hajar al-Asqalani, Taqrib al-Tahdhib.',
    search: 'Search by name (Arabic)…', all: 'All', grade: 'Ruling', gen: 'Generation', book: 'Collected in', results: 'narrators', more: 'Show more',
    find: 'Find hadith', full: 'Full entry', less: 'Hide', died: 'Died', gen1: 'Generation', loading: 'Loading narrators…', none: 'No narrators match.',
    source: 'Source: Taqrib al-Tahdhib by Ibn Hajar al-Asqalani (d. 852 AH), text from the OpenITI corpus (CC BY-NC-SA 4.0).',
    tip: 'Tip: Companions are listed under their given names, e.g. Abu Hurairah appears as عبد الرحمن بن صخر.',
    note: 'Rulings are Ibn Hajar’s own summary judgments; they are a starting point, not the last word on a narrator.'
  },
  ur: {
    title: 'رواۃ', lead: 'حافظ ابن حجر عسقلانی کی «تقریب التہذیب» سے 8800 سے زائد راویوں کے حالات اور ان پر حکم۔',
    search: 'نام سے تلاش کریں (عربی)…', all: 'سب', grade: 'حکم', gen: 'طبقہ', book: 'روایت کردہ', results: 'راوی', more: 'مزید دکھائیں',
    find: 'احادیث تلاش کریں', full: 'پوری عبارت', less: 'چھپائیں', died: 'وفات', gen1: 'طبقہ', loading: 'راوی لوڈ ہو رہے ہیں…', none: 'کوئی راوی نہیں ملا۔',
    source: 'ماخذ: تقریب التہذیب، حافظ ابن حجر عسقلانی (م 852ھ)، متن OpenITI سے (CC BY-NC-SA 4.0)۔',
    tip: 'مشورہ: صحابہ اپنے اصل نام سے درج ہیں، مثلاً ابوہریرہ کو «عبد الرحمن بن صخر» لکھ کر تلاش کریں۔',
    note: 'یہ احکام ابن حجر کا مختصر فیصلہ ہیں؛ یہ راوی کے بارے میں ابتدائی رہنمائی ہیں، آخری بات نہیں۔'
  },
  ar: {
    title: 'الرواة', lead: 'تراجم وأحكام أكثر من 8800 راوٍ من «تقريب التهذيب» للحافظ ابن حجر العسقلاني.',
    search: 'ابحث بالاسم…', all: 'الكل', grade: 'الحكم', gen: 'الطبقة', book: 'أخرج له', results: 'راوٍ', more: 'عرض المزيد',
    find: 'ابحث في الأحاديث', full: 'النص الكامل', less: 'إخفاء', died: 'الوفاة', gen1: 'الطبقة', loading: 'جارٍ تحميل الرواة…', none: 'لا يوجد رواة مطابقون.',
    source: 'المصدر: تقريب التهذيب لابن حجر العسقلاني (ت 852هـ)، النص من مكتبة OpenITI (CC BY-NC-SA 4.0).',
    tip: 'تنبيه: الصحابة مذكورون بأسمائهم الأصلية، مثل أبي هريرة: عبد الرحمن بن صخر.',
    note: 'الأحكام هي خلاصة ابن حجر، وهي نقطة بداية وليست الكلمة الأخيرة في الراوي.'
  }
};

// grade groups: key → label per language + tone
export const GRADE_GROUPS = [
  { k: 'comp', ar: ['صحابي', 'صحابية'], tone: 'gold', en: 'Companion', ur: 'صحابی', al: 'صحابي' },
  { k: 'thiqa', ar: ['ثقة', 'ثبت', 'حافظ', 'إمام', 'فقيه', 'عابد'], tone: 'good', en: 'Trustworthy (thiqa)', ur: 'ثقہ', al: 'ثقة' },
  { k: 'saduq', ar: ['صدوق'], tone: 'good2', en: 'Truthful (saduq)', ur: 'صدوق', al: 'صدوق' },
  { k: 'maqbul', ar: ['مقبول', 'مستور', 'مخضرم', 'يرسل', 'مرسل'], tone: 'mid', en: 'Acceptable / mixed', ur: 'مقبول / درمیانہ', al: 'مقبول' },
  { k: 'majhul', ar: ['مجهول', 'مجهول الحال'], tone: 'mid', en: 'Unknown (majhul)', ur: 'مجہول', al: 'مجهول' },
  { k: 'daif', ar: ['ضعيف', 'لين', 'لين الحديث', 'ليس بالقوي', 'منكر الحديث'], tone: 'weak', en: 'Weak (daif)', ur: 'ضعیف', al: 'ضعيف' },
  { k: 'matruk', ar: ['متروك', 'متهم', 'كذاب', 'رمي', 'مبتدع'], tone: 'bad', en: 'Abandoned / accused', ur: 'متروک / متہم', al: 'متروك' },
  { k: 'other', ar: [''], tone: 'none', en: 'Other', ur: 'دیگر', al: 'أخرى' }
];
export const groupOf = (g) => GRADE_GROUPS.find((x) => x.ar.includes(g)) || GRADE_GROUPS[GRADE_GROUPS.length - 1];

// Tabaqah in words
export const TAB = {
  en: ['', '1st: Companions', '2nd: senior Followers', '3rd: middle Followers', '4th: junior Followers (narrate from seniors)', '5th: junior Followers', '6th: met some Followers', '7th: senior Followers of the Followers', '8th: middle', '9th: junior', '10th: senior narrators of Followers of the Followers’ students', '11th: middle of them', '12th: junior of them'],
  ur: ['', 'پہلا: صحابہ', 'دوسرا: کبار تابعین', 'تیسرا: اوسط تابعین', 'چوتھا: تابعین (کبار سے روایت)', 'پانچواں: صغار تابعین', 'چھٹا: تابعین سے ملاقات', 'ساتواں: کبار تبع تابعین', 'آٹھواں: اوسط', 'نواں: صغار', 'دسواں: کبار آخذین', 'گیارہواں: اوسط', 'بارہواں: صغار'],
  ar: ['', 'الأولى: الصحابة', 'الثانية: كبار التابعين', 'الثالثة: وسطى التابعين', 'الرابعة: تلي الوسطى', 'الخامسة: صغار التابعين', 'السادسة: لقوا الصغار', 'السابعة: كبار أتباع التابعين', 'الثامنة: الوسطى', 'التاسعة: الصغرى', 'العاشرة: كبار الآخذين عن تبع الأتباع', 'الحادية عشرة: الوسطى', 'الثانية عشرة: الصغرى']
};
// Book code → short name (as used by Ibn Hajar)
export const BOOKS = {
  خ: ['Bukhari', 'البخاري'], خت: ['Bukhari (mu‘allaq)', 'البخاري معلقًا'], بخ: ['Adab al-Mufrad', 'الأدب المفرد'], عخ: ['Khalq Af‘al al-‘Ibad', 'خلق أفعال العباد'], ر: ['Juz’ al-Qira’a', 'جزء القراءة'], ي: ['Raf‘ al-Yadayn', 'رفع اليدين'],
  م: ['Muslim', 'مسلم'], مق: ['Muslim (intro)', 'مقدمة مسلم'], د: ['Abu Dawud', 'أبو داود'], مد: ['Marasil Abi Dawud', 'المراسيل'], صد: ['Fada’il al-Ansar', 'فضائل الأنصار'], خد: ['Nasikh', 'الناسخ'], قد: ['Qadar', 'القدر'], ف: ['Tafarrud', 'التفرد'], ل: ['Masa’il', 'المسائل'], كد: ['Musnad Malik', 'مسند مالك'],
  ت: ['Tirmidhi', 'الترمذي'], تم: ['Shama’il', 'الشمائل'], س: ['Nasa’i', 'النسائي'], عس: ['Musnad ‘Ali', 'مسند علي'], كن: ['Musnad Malik (Nasa’i)', 'مسند مالك'], سي: ['‘Amal al-Yawm', 'عمل اليوم والليلة'], ص: ['Khasa’is ‘Ali', 'خصائص علي'],
  ق: ['Ibn Majah', 'ابن ماجه'], فق: ['Tafsir Ibn Majah', 'تفسير ابن ماجه'], ع: ['The Six Books', 'الكتب الستة'], 4: ['The four Sunan', 'السنن الأربعة'], تمييز: ['For distinction only', 'تمييز']
};

export const SIX = ['خ', 'م', 'د', 'ت', 'س', 'ق'];
