import type { Locale } from "./i18n";

export interface PagesCopy {
  collections: {
    heading: string;
    intro: string;
    itemCount: string;
    open: string;
    back: string;
    itemsHeading: string;
  };
  search: {
    heading: string;
    placeholder: string;
    button: string;
    count: string;
    empty: string;
    loadMore: string;
    filters: { all: string; text: string; audio: string; image: string; periodical: string };
    fulltextHeading: string;
    fulltextIntro: string;
    fulltextLoading: string;
    fulltextUnavailable: string;
    fulltextEmpty: string;
    fulltextCount: string;
    fulltextTop: string;
    fulltextPage: string;
  };
  saved: {
    heading: string;
    count: string;
    emptyTitle: string;
    emptyBody: string;
    browse: string;
    remove: string;
    offlineHeading: string;
    offlineEmpty: string;
    offlineRemove: string;
  };
  item: {
    tabsLabel: string;
    tabs: { details: string; text: string; related: string; history: string; cite: string };
    details: {
      provenance: string;
      source: string;
      physical: string;
      subjects: string;
      identifiers: string;
      quality: string;
      sensitivity: string;
      rightsHolder: string;
      provider: string;
      viewSource: string;
      downloadOriginal: string;
      none: string;
    };
    text: { preview: string; transcript: string; readFull: string };
    related: { heading: string; empty: string };
    history: { heading: string; empty: string };
    cite: { style: string; copy: string; copied: string; downloadRecord: string; copyLink: string; linkCopied: string };
    report: {
      toggle: string;
      title: string;
      intro: string;
      reason: string;
      reasons: string[];
      note: string;
      notePlaceholder: string;
      submit: string;
      sending: string;
      success: string;
      error: string;
      close: string;
    };
  };
  reader: {
    offlineSave: string;
    offlineSaved: string;
    offlineRemove: string;
    offlineHint: string;
    loading: string;
    loadError: string;
    watchSource: string;
    fontLabel: string;
    fontOsma: string;
    fontSerif: string;
    modeLabel: string;
    pdfMode: string;
    textMode: string;
    audioMode: string;
    videoMode: string;
    imageMode: string;
    downloadOriginal: string;
    pdfLoading: string;
    pdfError: string;
    pdfZoomIn: string;
    pdfZoomOut: string;
    pdfRetry: string;
  };
  contribute: {
    heading: string;
    intro: string;
    stepKicker: string;
    stepNames: string[];
    typeTitle: string;
    types: string[];
    detailsTitle: string;
    fields: {
      title: string;
      titlePh: string;
      creator: string;
      creatorPh: string;
      place: string;
      placePh: string;
      description: string;
      descriptionPh: string;
      file: string;
      fileHint: string;
    };
    titleError: string;
    rightsTitle: string;
    rights: string[];
    consentTitle: string;
    consentBody: string;
    consentOptions: string[];
    privacy: string;
    submitError: string;
    uploadWarning: string;
    back: string;
    next: string;
    review: string;
    done: string;
    successTitle: string;
    successBody: string;
    summary: { reference: string; type: string; title: string; creator: string; rights: string; file: string; consent: string };
    emptyValue: string;
    defaultCreator: string;
  };
}

const so: PagesCopy = {
  collections: {
    heading: "Ururinta.",
    intro: "Ururino la dooratay oo walxo isku dhafan — sawirro, codad, khariidado iyo qoraallo.",
    itemCount: "{n} walxood",
    open: "Fur ururinta",
    back: "Ku noqo ururinta oo dhan",
    itemsHeading: "Walxaha ururintan",
  },
  search: {
    heading: "Raadi kaydka.",
    placeholder: "Raadi cinwaan, qoraa, goob ama mawduuc…",
    button: "Raadi",
    count: "{n} natiijo",
    empty: "Wax natiijo ah lagama helin. Isku day eray kale.",
    loadMore: "Arag wax dheeraad ah ({n} hadhay)",
    filters: { all: "Dhammaan", text: "Qoraal", audio: "Cod", image: "Sawir", periodical: "Wargeys" },
    fulltextHeading: "Gudaha qoraallada.",
    fulltextIntro: "Raadi erayada ku jira qoraallada OCR ee buugaagta iyo maqaallada la akhriyi karo.",
    fulltextLoading: "Waa la raadinayaa qoraallada…",
    fulltextUnavailable: "Raadinta qoraallada hadda lama heli karo.",
    fulltextEmpty: "Eraygan lagama helin gudaha qoraallada la akhriyi karo.",
    fulltextCount: "{pages} bog oo ku jira {items} qoraal",
    fulltextTop: "Muujinaya {n} bog oo ugu sarreeya",
    fulltextPage: "Bogga {n}",
  },
  saved: {
    heading: "Liisteyda kaydsan.",
    count: "{n} walxood oo kaydsan",
    emptyTitle: "Wali wax ma aad kaydsan.",
    emptyBody: "Fur walxaha oo taabo “Kaydso” si aad ugu soo noqoto mar dambe.",
    browse: "Arag shelf-ka",
    remove: "Ka saar liisteyda",
    offlineHeading: "Diyaar u ah in offline la akhriyo",
    offlineEmpty: "Wali wax walxood offline lama kaydin. Fur walxaha oo taabo “Kaydi offline”.",
    offlineRemove: "Ka saar kaydka offline",
  },
  item: {
    tabsLabel: "Qaybaha walxaha",
    tabs: { details: "Faahfaahin", text: "Qoraalka", related: "La xiriira", history: "Taariikhda", cite: "Tixraac" },
    details: {
      provenance: "Halka uu ka yimid",
      source: "Isha",
      physical: "Sifada muuqata",
      subjects: "Mawduucyada",
      identifiers: "Aqoonsiyada",
      quality: "Tayada",
      sensitivity: "Xasaasiyadda",
      rightsHolder: "Milkiilaha xuquuqda",
      provider: "Bixiyaha",
      viewSource: "Ka eeg isha asalka ah",
      downloadOriginal: "Soo deji faylka asalka ah",
      none: "Lama sheegin",
    },
    text: { preview: "Hordhac qoraalka", transcript: "Qoraalka codka", readFull: "Akhri qoraalka oo dhan" },
    related: { heading: "Walxaha la xiriira", empty: "Wali wax la xiriira lama xiriirin." },
    history: { heading: "Taariikhda kaydka", empty: "Wali taariikh lama diiwaan gelin." },
    cite: { style: "Qaabka tixraaca", copy: "Koobi tixraaca", copied: "La koobiyey", downloadRecord: "Soo deji diiwaanka (TXT)", copyLink: "Koobi xiriirka", linkCopied: "Xiriirka la koobiyey" },
    report: {
      toggle: "Soo sheeg khalad ama walaac",
      title: "Maxaa khaldan?",
      intro: "Ku sheeg cilad metadata, xuquuq ama xasaasiyad. Kooxdayadu way eegtaa.",
      reason: "Sababta",
      reasons: ["Macluumaad khaldan", "Xuquuq / la wareejin", "Tayo xumo ama bogag maqan", "Xasaasiyad dhaqameed", "Wax kale"],
      note: "Faahfaahin",
      notePlaceholder: "Noo sheeg waxa aad aragtay…",
      submit: "Dir warbixinta",
      sending: "Waa la dirayaa…",
      success: "Mahadsanid. Warbixintaada waa la helay — lambarka",
      error: "Warbixinta lama dirin karin. Hubi xiriirka oo isku day mar kale.",
      close: "Xir foomka",
    },
  },
  reader: {
    offlineSave: "Kaydi offline",
    offlineSaved: "Waa lagu kaydiyay offline",
    offlineRemove: "Ka saar kaydka offline",
    offlineHint: "Qoraalkani wuxuu ku shaqeeyaa xitaa internet-la'aan.",
    loading: "Qoraalka buuxa waa la soo rarayaa…",
    loadError: "Qoraalka buuxa lama soo rari karin — sharaxaadda kaydka ayaa la muujinayaa.",
    watchSource: "Daawan fiidiyowga isha",
    fontLabel: "Nooca faraha",
    fontOsma: "OLSC Osma",
    fontSerif: "Serif",
    modeLabel: "Habka akhriska",
    pdfMode: "PDF asalka",
    textMode: "Qoraal",
    audioMode: "Cod",
    videoMode: "Fiidiyow",
    imageMode: "Sawir",
    downloadOriginal: "Soo deji faylka",
    pdfLoading: "PDF-ga waa la soo rarayaa…",
    pdfError: "PDF-ga lama soo rari karin. Isticmaal badhanka soo dejinta ama isku day mar kale.",
    pdfZoomIn: "Ku day qoraalka PDF-ga",
    pdfZoomOut: "Yarayso qoraalka PDF-ga",
    pdfRetry: "Isku day mar kale",
  },
  contribute: {
    heading: "Wax ku dar kaydka.",
    intro: "Wax yar nooga sheeg waxa aad haysato. Waxba lama daabacayo ilaa xuquuqda la hubiyo.",
    stepKicker: "TALLAABADA 0{step} · {name}",
    stepNames: ["NOOCA", "SHARAXAAD", "XUQUUQDA", "DHAMMAAD"],
    typeTitle: "Maxaad rabtaa inaad xafiddo?",
    types: ["Buug ama qoraal", "Cod ama wareysi", "Sawir ama khariidad", "Wargeys ama waraaq"],
    detailsTitle: "Wax yar nooga sheeg.",
    fields: {
      title: "CINWAANKA AMA MAGACA",
      titlePh: "Tusaale: Cajaladdii awoowe",
      creator: "QOFKA SAMEEYEY / CODKA LEH",
      creatorPh: "Magac ama lama yaqaan",
      place: "GOOBTA IYO TAARIIKHDA",
      placePh: "Tusaale: Burco, 1974?",
      description: "SHARAXAAD GAABAN",
      descriptionPh: "Muxuu ka hadlayaa? Yaa ku jira?",
      file: "FAYLKA (IKHTIYAARI)",
      fileHint: "PDF, sawir, cod ama ZIP",
    },
    titleError: "Fadlan ku qor cinwaanka ama magaca.",
    rightsTitle: "Yaa oggolaan kara wadaagista?",
    rights: ["Aniga ayaa leh ama sameeyey", "Qoyskeyga ayaa haya", "Oggolaansho ayaan hayaa", "Ma hubo — caawimaad ayaan rabaa"],
    consentTitle: "Oggolaanshaha codka",
    consentBody: "Sidee qofka la duubay u oggolaaday in codkiisa la wadaago?",
    consentOptions: ["Oggolaansho qoran — wadaagis furan", "Oggolaansho qoran — gelitaan xaddidan", "Oggolaansho afka ah oo la duubay", "Qoysku wuu oggolaaday"],
    privacy: "Waxba lama daabacayo ilaa kooxdayadu ay kula xaqiijiso xuquuqda iyo heerka gelitaanka.",
    submitError: "Codsiga lama dirin karin. Hubi xiriirka internetka oo isku day mar kale.",
    uploadWarning: "Codsiga waa la diiwaan geliyay, laakiin faylka lama soo dirin karin (ugu badnaan 25 MB). Kooxdayadu way kula soo xiriiri doontaa.",
    back: "DIB U NOQO",
    next: "SII WAD",
    review: "DIR CODSIGA",
    done: "DHAMMEE",
    successTitle: "Waad ku mahadsan tahay ilaalinta xusuusta.",
    successBody: "Codsiyadaadii waa la diiwaan geliyay. Kooxdayadu waxay kala xaqiijin doontaa xuquuqda iyo tillaabada xigta.",
    summary: { reference: "Lambarka codsiga", type: "Nooca", title: "Cinwaanka", creator: "Qoraa", rights: "Xuquuqda", file: "Faylka", consent: "Oggolaanshaha" },
    emptyValue: "—",
    defaultCreator: "Lama sheegin",
  },
};

const en: PagesCopy = {
  collections: {
    heading: "Collections.",
    intro: "Curated collections bringing images, voices, maps and texts together.",
    itemCount: "{n} items",
    open: "Open collection",
    back: "All collections",
    itemsHeading: "Items in this collection",
  },
  search: {
    heading: "Search the archive.",
    placeholder: "Search title, creator, place or subject…",
    button: "Search",
    count: "{n} results",
    empty: "No results found. Try another word.",
    loadMore: "Show more ({n} remaining)",
    filters: { all: "All", text: "Text", audio: "Audio", image: "Image", periodical: "Periodical" },
    fulltextHeading: "Inside the texts.",
    fulltextIntro: "Search every word inside the OCR texts of readable books and articles.",
    fulltextLoading: "Searching inside texts…",
    fulltextUnavailable: "Full-text search is unavailable right now.",
    fulltextEmpty: "This word was not found inside the readable texts.",
    fulltextCount: "{pages} pages across {items} texts",
    fulltextTop: "Showing the top {n} pages",
    fulltextPage: "Page {n}",
  },
  saved: {
    heading: "Saved list.",
    count: "{n} saved items",
    emptyTitle: "Nothing saved yet.",
    emptyBody: "Open an item and press “Save” to come back to it later.",
    browse: "Browse the shelf",
    remove: "Remove from saved",
    offlineHeading: "Ready to read offline",
    offlineEmpty: "Nothing is saved for offline reading yet. Open an item and press “Save offline”.",
    offlineRemove: "Remove offline copy",
  },
  item: {
    tabsLabel: "Item sections",
    tabs: { details: "Details", text: "Text", related: "Related", history: "History", cite: "Cite" },
    details: {
      provenance: "Provenance",
      source: "Source",
      physical: "Physical description",
      subjects: "Subjects",
      identifiers: "Identifiers",
      quality: "Quality",
      sensitivity: "Sensitivity",
      rightsHolder: "Rights holder",
      provider: "Provider",
      viewSource: "View original source",
      downloadOriginal: "Download original file",
      none: "Not recorded",
    },
    text: { preview: "Text preview", transcript: "Audio transcript", readFull: "Read the full text" },
    related: { heading: "Related items", empty: "No related items have been linked yet." },
    history: { heading: "Catalogue history", empty: "No history has been recorded yet." },
    cite: { style: "Citation style", copy: "Copy citation", copied: "Copied", downloadRecord: "Download record (TXT)", copyLink: "Copy link", linkCopied: "Link copied" },
    report: {
      toggle: "Report an issue or concern",
      title: "What is wrong?",
      intro: "Tell us about a metadata error, a rights concern or sensitive content. Our team reviews every report.",
      reason: "Reason",
      reasons: ["Incorrect metadata", "Rights / takedown", "Poor scan or missing pages", "Cultural sensitivity", "Something else"],
      note: "Details",
      notePlaceholder: "Tell us what you noticed…",
      submit: "Send report",
      sending: "Sending…",
      success: "Thank you. Your report was received — reference",
      error: "The report could not be sent. Check your connection and try again.",
      close: "Close form",
    },
  },
  reader: {
    offlineSave: "Save offline",
    offlineSaved: "Saved offline",
    offlineRemove: "Remove offline copy",
    offlineHint: "This text stays available without an internet connection.",
    loading: "Loading full text…",
    loadError: "The full text could not be loaded — showing the catalogue description.",
    watchSource: "Watch video at source",
    fontLabel: "Reader typeface",
    fontOsma: "OLSC Osma",
    fontSerif: "Serif",
    modeLabel: "Reading mode",
    pdfMode: "Original PDF",
    textMode: "Text",
    audioMode: "Audio",
    videoMode: "Video",
    imageMode: "Image",
    downloadOriginal: "Download file",
    pdfLoading: "Loading PDF…",
    pdfError: "The PDF could not be loaded. Use download or try again.",
    pdfZoomIn: "Zoom in PDF",
    pdfZoomOut: "Zoom out PDF",
    pdfRetry: "Try again",
  },
  contribute: {
    heading: "Add to the archive.",
    intro: "Tell us a little about what you have. Nothing is published until rights are confirmed.",
    stepKicker: "STEP 0{step} · {name}",
    stepNames: ["TYPE", "DETAILS", "RIGHTS", "DONE"],
    typeTitle: "What would you like to preserve?",
    types: ["Book or document", "Audio or interview", "Photograph or map", "Newspaper or paper"],
    detailsTitle: "Tell us a little about it.",
    fields: {
      title: "TITLE OR NAME",
      titlePh: "Example: Grandfather's tape",
      creator: "CREATOR / SPEAKER",
      creatorPh: "Name, or unknown",
      place: "PLACE AND DATE",
      placePh: "Example: Burao, 1974?",
      description: "SHORT DESCRIPTION",
      descriptionPh: "What is it about? Who is in it?",
      file: "FILE (OPTIONAL)",
      fileHint: "PDF, image, audio or ZIP",
    },
    titleError: "Please enter a title or name.",
    rightsTitle: "Who can allow sharing?",
    rights: ["I own it or made it", "My family holds it", "I have permission", "I'm not sure — I need help"],
    consentTitle: "Recording consent",
    consentBody: "How did the person recorded agree to share their voice?",
    consentOptions: ["Written consent — open sharing", "Written consent — restricted access", "Recorded spoken consent", "Approved by the family"],
    privacy: "Nothing is published until our team confirms rights and access level with you.",
    submitError: "The request could not be sent. Check your connection and try again.",
    uploadWarning: "Your request was recorded, but the file could not be uploaded (25 MB max). Our team will follow up with you.",
    back: "BACK",
    next: "CONTINUE",
    review: "SUBMIT REQUEST",
    done: "DONE",
    successTitle: "Thank you for preserving memory.",
    successBody: "Your request has been recorded. Our team will confirm rights and the next steps with you.",
    summary: { reference: "Reference", type: "Type", title: "Title", creator: "Creator", rights: "Rights", file: "File", consent: "Consent" },
    emptyValue: "—",
    defaultCreator: "Not stated",
  },
};

const ar: PagesCopy = {
  collections: {
    heading: "المجموعات.",
    intro: "مجموعات مختارة تجمع الصور والأصوات والخرائط والنصوص.",
    itemCount: "{n} مادة",
    open: "افتح المجموعة",
    back: "كل المجموعات",
    itemsHeading: "مواد هذه المجموعة",
  },
  search: {
    heading: "ابحث في الأرشيف.",
    placeholder: "ابحث عن عنوان أو مؤلف أو مكان أو موضوع…",
    button: "ابحث",
    count: "{n} نتيجة",
    empty: "لا توجد نتائج. جرّب كلمة أخرى.",
    loadMore: "اعرض المزيد ({n} متبقٍ)",
    filters: { all: "الكل", text: "نص", audio: "صوت", image: "صورة", periodical: "صحيفة" },
    fulltextHeading: "داخل النصوص.",
    fulltextIntro: "ابحث في كل كلمات النصوص الممسوحة ضوئياً للكتب والمقالات القابلة للقراءة.",
    fulltextLoading: "جارٍ البحث داخل النصوص…",
    fulltextUnavailable: "البحث داخل النصوص غير متاح حالياً.",
    fulltextEmpty: "لم تُعثر على هذه الكلمة داخل النصوص القابلة للقراءة.",
    fulltextCount: "{pages} صفحة في {items} نصاً",
    fulltextTop: "عرض أفضل {n} صفحات",
    fulltextPage: "صفحة {n}",
  },
  saved: {
    heading: "القائمة المحفوظة.",
    count: "{n} مادة محفوظة",
    emptyTitle: "لم تحفظ أي شيء بعد.",
    emptyBody: "افتح مادة واضغط «احفظ» لتعود إليها لاحقاً.",
    browse: "تصفّح الرف",
    remove: "إزالة من القائمة",
    offlineHeading: "جاهز للقراءة دون اتصال",
    offlineEmpty: "لم تحفظ أي مادة للقراءة دون اتصال بعد. افتح مادة واضغط «احفظ دون اتصال».",
    offlineRemove: "إزالة النسخة دون اتصال",
  },
  item: {
    tabsLabel: "أقسام المادة",
    tabs: { details: "التفاصيل", text: "النص", related: "مواد ذات صلة", history: "السجل", cite: "الاقتباس" },
    details: {
      provenance: "مصدر الحيازة",
      source: "المصدر",
      physical: "الوصف المادي",
      subjects: "الموضوعات",
      identifiers: "المعرّفات",
      quality: "الجودة",
      sensitivity: "الحساسية",
      rightsHolder: "صاحب الحقوق",
      provider: "المزوّد",
      viewSource: "عرض المصدر الأصلي",
      downloadOriginal: "تنزيل الملف الأصلي",
      none: "غير مسجّل",
    },
    text: { preview: "مقتطف من النص", transcript: "نص التسجيل الصوتي", readFull: "اقرأ النص كاملاً" },
    related: { heading: "مواد ذات صلة", empty: "لم تُربط مواد ذات صلة بعد." },
    history: { heading: "سجل الفهرسة", empty: "لم يُسجَّل أي تاريخ بعد." },
    cite: { style: "نمط الاقتباس", copy: "انسخ الاقتباس", copied: "تم النسخ", downloadRecord: "نزّل السجل (TXT)", copyLink: "انسخ الرابط", linkCopied: "تم نسخ الرابط" },
    report: {
      toggle: "أبلغ عن خطأ أو قلق",
      title: "ما الخطأ؟",
      intro: "أخبرنا عن خطأ في البيانات أو مسألة حقوق أو محتوى حساس. يراجع فريقنا كل تقرير.",
      reason: "السبب",
      reasons: ["بيانات غير صحيحة", "حقوق / طلب إزالة", "مسح رديء أو صفحات ناقصة", "حساسية ثقافية", "شيء آخر"],
      note: "تفاصيل",
      notePlaceholder: "أخبرنا بما لاحظته…",
      submit: "أرسل التقرير",
      sending: "جارٍ الإرسال…",
      success: "شكراً لك. تم استلام تقريرك — الرقم المرجعي",
      error: "تعذّر إرسال التقرير. تحقق من اتصالك وحاول مجدداً.",
      close: "أغلق النموذج",
    },
  },
  reader: {
    offlineSave: "احفظ دون اتصال",
    offlineSaved: "محفوظ دون اتصال",
    offlineRemove: "إزالة النسخة دون اتصال",
    offlineHint: "يبقى هذا النص متاحاً دون اتصال بالإنترنت.",
    loading: "جارٍ تحميل النص الكامل…",
    loadError: "تعذّر تحميل النص الكامل — يُعرض وصف الفهرس.",
    watchSource: "شاهد الفيديو في المصدر",
    fontLabel: "نوع الخط",
    fontOsma: "OLSC Osma",
    fontSerif: "Serif",
    modeLabel: "وضع القراءة",
    pdfMode: "ملف PDF الأصلي",
    textMode: "نص",
    audioMode: "صوت",
    videoMode: "فيديو",
    imageMode: "صورة",
    downloadOriginal: "تنزيل الملف",
    pdfLoading: "جارٍ تحميل ملف PDF…",
    pdfError: "تعذّر تحميل ملف PDF. استخدم التنزيل أو حاول مجدداً.",
    pdfZoomIn: "تكبير ملف PDF",
    pdfZoomOut: "تصغير ملف PDF",
    pdfRetry: "حاول مجدداً",
  },
  contribute: {
    heading: "أضف إلى الأرشيف.",
    intro: "أخبرنا قليلاً عمّا لديك. لا يُنشر شيء قبل التحقق من الحقوق.",
    stepKicker: "الخطوة 0{step} · {name}",
    stepNames: ["النوع", "التفاصيل", "الحقوق", "تم"],
    typeTitle: "ماذا تريد أن تحفظ؟",
    types: ["كتاب أو وثيقة", "صوت أو مقابلة", "صورة أو خريطة", "صحيفة أو ورقة"],
    detailsTitle: "أخبرنا قليلاً عنه.",
    fields: {
      title: "العنوان أو الاسم",
      titlePh: "مثال: شريط الجدّ",
      creator: "المنشئ / المتحدث",
      creatorPh: "الاسم أو غير معروف",
      place: "المكان والتاريخ",
      placePh: "مثال: بورعو، 1974؟",
      description: "وصف قصير",
      descriptionPh: "عمّ يتحدث؟ ومن فيه؟",
      file: "الملف (اختياري)",
      fileHint: "PDF أو صورة أو صوت أو ZIP",
    },
    titleError: "يرجى إدخال عنوان أو اسم.",
    rightsTitle: "من يمكنه الموافقة على المشاركة؟",
    rights: ["أنا مالكه أو أنشأته", "عائلتي تحتفظ به", "لديّ إذن", "لست متأكداً — أحتاج مساعدة"],
    consentTitle: "الموافقة على التسجيل",
    consentBody: "كيف وافق الشخص المسجّل على مشاركة صوته؟",
    consentOptions: ["موافقة خطية — مشاركة مفتوحة", "موافقة خطية — وصول مقيّد", "موافقة شفهية مسجّلة", "بموافقة العائلة"],
    privacy: "لا يُنشر أي شيء قبل أن يؤكد فريقنا الحقوق ومستوى الوصول معك.",
    submitError: "تعذّر إرسال الطلب. تحقق من اتصالك وحاول مجدداً.",
    uploadWarning: "تم تسجيل الطلب، لكن تعذّر رفع الملف (الحد الأقصى 25 ميغابايت). سيتواصل معك الفريق.",
    back: "رجوع",
    next: "متابعة",
    review: "إرسال الطلب",
    done: "تم",
    successTitle: "شكراً لحفظك الذاكرة.",
    successBody: "تم تسجيل طلبك. سيتواصل معك الفريق لتأكيد الحقوق والخطوات التالية.",
    summary: { reference: "الرقم المرجعي", type: "النوع", title: "العنوان", creator: "المنشئ", rights: "الحقوق", file: "الملف", consent: "الموافقة" },
    emptyValue: "—",
    defaultCreator: "غير مذكور",
  },
};

export const pagesCopy: Record<Locale, PagesCopy> = { so, en, ar };
