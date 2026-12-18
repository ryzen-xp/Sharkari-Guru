export type Localized = { en: string; hi: string };
const text = (en: string, hi: string): Localized => ({ en, hi });
export type SchemeSection = {
  id: "benefits" | "eligibility" | "documents" | "fees" | "steps" | "availability";
  items: Localized[];
  sources: number[];
};
export type Scheme = {
  slug: string;
  title: Localized;
  summary: Localized;
  benefit: Localized;
  feeSummary: Localized;
  reviewedAt: string;
  age: Localized;
  beneficiaries: Localized;
  applicationChannels: Localized;
  officialUrl: string;
  sections: SchemeSection[];
  sources: { title: string; href: string }[];
};

export const schemes: Scheme[] = [
  {
    slug: "pm-surya-ghar",
    age: text("Household eligibility applies; no age range is specified in the reviewed guidance.", "परिवार की पात्रता लागू है; देखे गए निर्देश में आयु सीमा निर्दिष्ट नहीं है।"),
    beneficiaries: text("Eligible residential households with a suitable roof and electricity connection.", "उपयुक्त छत और बिजली कनेक्शन वाले पात्र आवासीय परिवार।"),
    applicationChannels: text("Apply on the national PM Surya Ghar portal. Installation and inspection are coordinated with a registered vendor and your DISCOM.", "राष्ट्रीय पीएम सूर्य घर पोर्टल पर आवेदन करें। स्थापना और निरीक्षण पंजीकृत विक्रेता तथा बिजली कंपनी के साथ होते हैं।"),
    title: text("PM Surya Ghar: Muft Bijli Yojana", "पीएम सूर्य घर: मुफ्त बिजली योजना"),
    summary: text("Support for residential rooftop solar installations. Read the eligibility, costs and approval process before choosing a vendor.", "घरों की छत पर सोलर लगाने के लिए सहायता। विक्रेता चुनने से पहले पात्रता, खर्च और स्वीकृति प्रक्रिया पढ़ें।"),
    benefit: text("Standard central subsidy up to ₹78,000", "मानक केंद्रीय सब्सिडी ₹78,000 तक"),
    feeSummary: text("Installation costs apply", "स्थापना का खर्च लागू"),
    reviewedAt: "2026-12-18",
    officialUrl: "https://www.pmsuryaghar.gov.in/",
    sections: [
      { id: "benefits", sources: [0], items: [text("Standard central assistance: ₹30,000 for 1 kW, ₹60,000 for 2 kW, and ₹78,000 for 3 kW or more. Check the portal for the rate applicable to your location.", "मानक केंद्रीय सहायता: 1 kW पर ₹30,000, 2 kW पर ₹60,000 और 3 kW या अधिक पर ₹78,000। अपने क्षेत्र की लागू दर पोर्टल पर देखें।"), text("Solar generation can reduce electricity bills; savings depend on the system and consumption. The subsidy is not a promise of a completely free installation.", "सोलर से बिजली का बिल घट सकता है; बचत सिस्टम और उपयोग पर निर्भर है। सब्सिडी का अर्थ पूरी तरह मुफ्त स्थापना नहीं है।")] },
      { id: "eligibility", sources: [0], items: [text("An Indian household with a suitable roof, ownership of the house and a valid electricity connection.", "भारतीय परिवार के पास अपना घर, सोलर लगाने योग्य छत और वैध बिजली कनेक्शन होना चाहिए।"), text("The household must not have already received another subsidy for solar panels. DISCOM and scheme conditions also apply.", "परिवार ने सोलर पैनलों के लिए दूसरी सब्सिडी न ली हो। बिजली वितरण कंपनी और योजना की शर्तें भी लागू हैं।")] },
      { id: "documents", sources: [1, 2], items: [text("Keep your electricity consumer/account number, contact details and bank passbook or cancelled cheque ready.", "बिजली उपभोक्ता/खाता संख्या, संपर्क विवरण और बैंक पासबुक या रद्द चेक तैयार रखें।"), text("Provide Aadhaar authentication or the permitted enrolment/identity alternatives under the official notification.", "आधिकारिक अधिसूचना के अनुसार आधार सत्यापन या अनुमत नामांकन/पहचान विकल्प दें।"), text("Vendor agreement, net-metering agreement and installation/inspection records are needed at the relevant stages.", "संबंधित चरणों में विक्रेता समझौता, नेट-मीटरिंग समझौता और स्थापना/निरीक्षण रिकॉर्ड चाहिए।")] },
      { id: "fees", sources: [1], items: [text("There is no single fixed all-inclusive fee: MNRE lists applicable charges as dependent on installed system capacity. Ask the vendor and DISCOM for an itemised quotation.", "एक निश्चित कुल शुल्क नहीं है: एमएनआरई के अनुसार खर्च स्थापित सिस्टम की क्षमता पर निर्भर है। विक्रेता और बिजली कंपनी से मदवार अनुमान लें।"), text("Installation, metering and any loan costs are distinct from the subsidy. A flat ₹0 cost or guaranteed loan rate is not stated here.", "स्थापना, मीटर और ऋण का खर्च सब्सिडी से अलग है। यहाँ कुल खर्च ₹0 या ऋण की निश्चित दर का दावा नहीं किया गया है।")] },
      { id: "steps", sources: [0, 3], items: [text("Register on the national portal with your state, DISCOM and consumer details; submit the rooftop-solar request.", "राष्ट्रीय पोर्टल पर राज्य, बिजली कंपनी और उपभोक्ता विवरण से पंजीकरण कर रूफटॉप सोलर आवेदन दें।"), text("Follow the applicable DISCOM process, choose a registered vendor and agree the costs before installation.", "लागू बिजली कंपनी प्रक्रिया पूरी करें, पंजीकृत विक्रेता चुनें और स्थापना से पहले खर्च तय करें।"), text("Upload installation records and complete metering and DISCOM inspection. Submit bank details for subsidy processing after approval.", "स्थापना रिकॉर्ड अपलोड करें और मीटरिंग व बिजली कंपनी का निरीक्षण पूरा करें। स्वीकृति के बाद सब्सिडी के लिए बैंक विवरण दें।")] },
      { id: "availability", sources: [1, 3], items: [text("This is an application guide, not a confirmed approval or deadline notice. Processing time depends on installation and verification; check your portal dashboard for current requirements.", "यह आवेदन मार्गदर्शिका है, स्वीकृति या अंतिम तिथि की पुष्टि नहीं। समय स्थापना और सत्यापन पर निर्भर है; वर्तमान आवश्यकताएँ पोर्टल डैशबोर्ड पर देखें।")] },
    ],
    sources: [
      { title: "PIB — eligibility and subsidy", href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2010757&lang=2&reg=3" },
      { title: "MNRE — Citizen’s Charter (2026)", href: "https://cdnbbsr.s3waas.gov.in/s3716e1b8c6cd17b771da77391355749f3/uploads/2026/03/202603191833866183.pdf" },
      { title: "Gazette — Aadhaar requirements (2026)", href: "https://egazette.gov.in/WriteReadData/2026/270903.pdf" },
      { title: "Operational guidelines — DISCOM process", href: "https://www.meecl.nic.in/wp-content/uploads/2024/08/Annexure-C-Operational-Guidelines-for-the-Implementation-of-PM-Surya-Ghar-Muft-Bijli-Yojana.pdf" },
    ],
  },
  {
    slug: "pm-vishwakarma",
    age: text("Minimum 18 years on registration. No upper age limit is specified in the reviewed guidance.", "पंजीकरण पर न्यूनतम 18 वर्ष। देखे गए निर्देश में अधिकतम आयु निर्दिष्ट नहीं है।"),
    beneficiaries: text("Eligible self-employed artisans in 18 notified trades; one member per family.", "18 अधिसूचित ट्रेड के पात्र स्वरोज़गारी कारीगर; प्रति परिवार एक सदस्य।"),
    applicationChannels: text("Visit your nearest Common Service Centre (CSC) for assisted registration and Aadhaar biometric authentication. Confirm new-enrolment availability first.", "सहायता से पंजीकरण और आधार बायोमेट्रिक सत्यापन हेतु नज़दीकी सीएससी जाएँ। पहले नए नामांकन की उपलब्धता पूछें।"),
    title: text("PM Vishwakarma", "पीएम विश्वकर्मा"),
    summary: text("A scheme for self-employed traditional artisans, combining recognition, training, tool support and conditional credit assistance.", "स्वरोज़गार करने वाले पारंपरिक कारीगरों के लिए पहचान, प्रशिक्षण, औज़ार सहायता और शर्तों के साथ ऋण सहायता की योजना।"),
    benefit: text("Toolkit support up to ₹15,000", "औज़ार सहायता ₹15,000 तक"),
    feeSummary: text("₹0 government registration fee", "सरकारी पंजीकरण शुल्क ₹0"),
    reviewedAt: "2026-12-18",
    officialUrl: "https://pmvishwakarma.gov.in/",
    sections: [
      { id: "benefits", sources: [0], items: [text("Recognition through a certificate/ID, training with a ₹500 daily stipend, and toolkit incentive up to ₹15,000, subject to scheme stages.", "योजना के चरणों के अनुसार प्रमाणपत्र/आईडी, ₹500 दैनिक भत्ते सहित प्रशिक्षण और ₹15,000 तक औज़ार प्रोत्साहन।"), text("Eligible borrowers may receive loans up to ₹1 lakh and ₹2 lakh in separate tranches at a 5% beneficiary interest rate. These are repayable loans, not grants; approval and second-tranche conditions apply.", "पात्र आवेदकों को अलग चरणों में ₹1 लाख और ₹2 लाख तक ऋण 5% लाभार्थी ब्याज दर पर मिल सकता है। यह चुकाने वाला ऋण है, अनुदान नहीं; स्वीकृति और दूसरे चरण की शर्तें लागू हैं।")] },
      { id: "eligibility", sources: [0, 1], items: [text("Age 18 or older; self-employed in the unorganised sector and working with hands/tools in one of the 18 notified traditional trades.", "आयु कम से कम 18 वर्ष; असंगठित क्षेत्र में स्वरोज़गार और 18 अधिसूचित पारंपरिक ट्रेड में हाथ/औज़ार से काम करना आवश्यक।"), text("One member per family (husband, wife and unmarried children). Government employees and their family members are excluded.", "एक परिवार (पति, पत्नी और अविवाहित बच्चे) से एक सदस्य। सरकारी कर्मचारी और उनके परिवार पात्र नहीं हैं।"), text("Similar government credit in the previous five years can affect eligibility. Fully repaid MUDRA or PM SVANidhi loans have an exception; outstanding loans do not.", "पिछले पाँच वर्षों का समान सरकारी ऋण पात्रता को प्रभावित कर सकता है। पूरी तरह चुकाए मुद्रा या पीएम स्वनिधि ऋण के लिए छूट है; बकाया ऋण के लिए नहीं।")] },
      { id: "documents", sources: [1], items: [text("Aadhaar, active mobile number, bank details and ration card. Without a ration card, provide Aadhaar details of all family members.", "आधार, सक्रिय मोबाइल नंबर, बैंक विवरण और राशन कार्ड। राशन कार्ड न हो तो सभी परिवार सदस्यों के आधार विवरण दें।"), text("The CSC can help with opening a bank account if needed. Additional information may be requested during verification or loan assessment.", "ज़रूरत पर सीएससी बैंक खाता खुलवाने में सहायता कर सकता है। सत्यापन या ऋण जाँच में अतिरिक्त जानकारी माँगी जा सकती है।")] },
      { id: "fees", sources: [2], items: [text("Government application and scheme registration are free (₹0). Do not confuse registration with repayment and interest on an optional loan.", "सरकारी आवेदन और योजना पंजीकरण मुफ्त (₹0) हैं। पंजीकरण को वैकल्पिक ऋण की किस्त और ब्याज से अलग समझें।")] },
      { id: "steps", sources: [1, 3], items: [text("Ask your nearest Common Service Centre whether new registration is available; bring the required documents.", "नज़दीकी सीएससी से नए पंजीकरण की उपलब्धता पूछें और आवश्यक दस्तावेज़ ले जाएँ।"), text("Complete the assisted portal application and Aadhaar-based biometric authentication; retain the registration details.", "सहायता से पोर्टल आवेदन और आधार आधारित बायोमेट्रिक सत्यापन पूरा करें; पंजीकरण विवरण सुरक्षित रखें।"), text("Local verification, district review and screening precede approval. Training, toolkit and any loan follow their own eligibility and processing stages.", "स्वीकृति से पहले स्थानीय सत्यापन, जिला समीक्षा और स्क्रीनिंग होती है। प्रशिक्षण, औज़ार और ऋण के अलग पात्रता व प्रक्रिया चरण हैं।")] },
      { id: "availability", sources: [3], items: [text("The 30-lakh registration target has been achieved. Confirm fresh enrolment availability with the portal/CSC; this page does not promise that new applications are open.", "30 लाख पंजीकरण का लक्ष्य पूरा हो चुका है। नए नामांकन की उपलब्धता पोर्टल/सीएससी से पूछें; यह पेज नए आवेदन खुले होने का दावा नहीं करता।")] },
    ],
    sources: [
      { title: "Ministry of MSME — PM Vishwakarma", href: "https://pmvishwakarma.gov.in/" },
      { title: "Official FAQ — eligibility and documents", href: "https://pmvishwakarma.gov.in/Home/FAQ" },
      { title: "Government notice — free applications", href: "https://ipr.nagaland.gov.in/ic-department-free-applications-pm-vishwakarma-udyam" },
      { title: "PIB — September 2026 scheme update", href: "https://www.pib.gov.in/PressNoteDetails.aspx?ModuleId=3&NoteId=159998&id=159998&lang=1&reg=1" },
    ],
  },
  {
    slug: "pm-kisan",
    age: text("Family and landholding eligibility applies; no separate applicant age range is specified here.", "परिवार और भूमि की पात्रता लागू है; यहाँ आवेदक की अलग आयु सीमा निर्दिष्ट नहीं है।"),
    beneficiaries: text("Eligible cultivable-landholding farmer families, subject to State/UT verification and exclusions.", "राज्य/केंद्र शासित प्रदेश के सत्यापन और अपवर्जन के अधीन पात्र कृषि भूमिधारक किसान परिवार।"),
    applicationChannels: text("Use New Farmer Registration on the PM-KISAN portal. CSC/SSK centres support biometric eKYC; contact the local agriculture office for land-record corrections.", "पीएम-किसान पोर्टल पर नया किसान पंजीकरण करें। सीएससी/एसएसके पर बायोमेट्रिक ईकेवाईसी सहायता मिलती है; भूमि रिकॉर्ड सुधार हेतु स्थानीय कृषि कार्यालय से संपर्क करें।"),
    title: text("PM-KISAN Samman Nidhi", "पीएम-किसान सम्मान निधि"),
    summary: text("Income support for eligible cultivable-landholding farmer families, paid after State/UT verification and required identity and banking checks.", "पात्र कृषि भूमि वाले किसान परिवारों को राज्य/केंद्र शासित प्रदेश के सत्यापन और आवश्यक पहचान व बैंक जाँच के बाद आय सहायता।"),
    benefit: text("₹6,000 per year per eligible family", "प्रति पात्र परिवार ₹6,000 सालाना"),
    feeSummary: text("Registration and eKYC charges differ", "पंजीकरण और ईकेवाईसी शुल्क अलग हैं"),
    reviewedAt: "2026-12-18",
    officialUrl: "https://pmkisan.gov.in/",
    sections: [
      { id: "benefits", sources: [0], items: [text("₹6,000 annually in three ₹2,000 instalments, transferred to an eligible family's Aadhaar-seeded bank account. Registration alone does not guarantee payment.", "पात्र परिवार के आधार से जुड़े बैंक खाते में सालाना ₹6,000 की तीन ₹2,000 किस्तें। केवल पंजीकरण से भुगतान की गारंटी नहीं है।")] },
      { id: "eligibility", sources: [1, 2], items: [text("Cultivable-landholding farmer families, subject to official land records and exclusion rules. Multiple members of the same family cannot claim separate benefits.", "आधिकारिक भूमि रिकॉर्ड और अपवर्जन नियमों के अधीन कृषि भूमि वाले किसान परिवार पात्र हैं। एक परिवार के कई सदस्य अलग लाभ नहीं ले सकते।"), text("Exclusions cover institutional landholders and specified higher-income groups, including income-tax payers, specified public office holders, serving/retired government staff and practising registered professionals. Employee and pension exceptions are detailed in the official rules.", "संस्थागत भूमिधारक और निर्दिष्ट उच्च आय वर्ग, जैसे आयकरदाता, निर्दिष्ट सार्वजनिक पदधारक, सेवारत/सेवानिवृत्त सरकारी कर्मचारी और प्रैक्टिस करने वाले पंजीकृत पेशेवर अपात्र हैं। कर्मचारी व पेंशन संबंधी अपवाद आधिकारिक नियमों में हैं।"), text("Land acquired after 1 February 2019 and duplicate family claims may require physical verification. Check your individual eligibility rather than assuming land ownership alone is sufficient.", "1 फरवरी 2019 के बाद प्राप्त भूमि और एक परिवार के कई दावों में भौतिक सत्यापन आवश्यक हो सकता है। केवल भूमि होने को पर्याप्त न मानें; अपनी पात्रता जाँचें।")] },
      { id: "documents", sources: [0, 3], items: [text("Aadhaar, a working mobile number, bank account/IFSC details and land records for the State/UT checks. Aadhaar-linked mobile is needed for OTP eKYC.", "राज्य/केंद्र शासित प्रदेश की जाँच हेतु आधार, चालू मोबाइल, बैंक खाता/आईएफएससी और भूमि रिकॉर्ड। ओटीपी ईकेवाईसी के लिए आधार से जुड़ा मोबाइल चाहिए।"), text("Land-record seeding, Aadhaar-seeded banking and completed eKYC are mandatory for benefit release.", "लाभ भुगतान के लिए भूमि रिकॉर्ड सीडिंग, आधार से जुड़ा बैंक खाता और पूरी ईकेवाईसी आवश्यक हैं।")] },
      { id: "fees", sources: [3], items: [text("The reviewed official guidance does not specify a separate new-registration fee; do not treat that as confirmation that every assisted service is free.", "देखे गए आधिकारिक निर्देश में नए पंजीकरण का अलग शुल्क निर्दिष्ट नहीं है; इससे हर सहायता सेवा मुफ्त होने की पुष्टि नहीं होती।"), text("The Ministry's eKYC process note lists a ₹15 convenience fee for biometric eKYC at CSC/SSK. This is a service charge, not an instalment or a scheme benefit; confirm the current authorised charge before paying.", "मंत्रालय की ईकेवाईसी प्रक्रिया में सीएससी/एसएसके पर बायोमेट्रिक ईकेवाईसी का सुविधा शुल्क ₹15 है। यह सेवा शुल्क है, किस्त या लाभ नहीं; भुगतान से पहले वर्तमान अधिकृत शुल्क पूछें।")] },
      { id: "steps", sources: [2, 3, 4], items: [text("Visit the official PM-KISAN portal and select New Farmer Registration. Complete Aadhaar authentication and submit the requested personal and land details.", "आधिकारिक पीएम-किसान पोर्टल पर नया किसान पंजीकरण चुनें। आधार सत्यापन और माँगी गई व्यक्तिगत व भूमि जानकारी जमा करें।"), text("Complete eKYC through the supported OTP, biometric or face-authentication method, and ensure your bank and land records are correctly linked.", "समर्थित ओटीपी, बायोमेट्रिक या चेहरे के सत्यापन से ईकेवाईसी करें और बैंक व भूमि रिकॉर्ड सही जुड़वाएँ।"), text("Keep the registration number. Use Know Your Status to track verification/payment and contact your local agriculture office for record corrections.", "पंजीकरण संख्या रखें। Know Your Status में सत्यापन/भुगतान देखें और रिकॉर्ड सुधार के लिए स्थानीय कृषि कार्यालय से संपर्क करें।")] },
      { id: "availability", sources: [2], items: [text("Payment depends on verification and eligibility for each instalment. No next-instalment date or guaranteed approval is promised on this page.", "भुगतान हर किस्त की पात्रता और सत्यापन पर निर्भर है। इस पेज पर अगली किस्त की तारीख या निश्चित स्वीकृति का वादा नहीं है।")] },
    ],
    sources: [
      { title: "PIB — PM-KISAN benefit and mandatory checks", href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2112399&lang=1&reg=3" },
      { title: "Government scheme page — exclusions", href: "https://ghaziabad.nic.in/en/scheme/pradhan-mantri-kisan-samman-nidhi-yojana/" },
      { title: "PM-KISAN — current eligibility/status notices", href: "https://pmkisan.gov.in/?frmapp=yes" },
      { title: "Ministry — eKYC methods and ₹15 service charge", href: "https://pmkisan.gov.in/Documents/Note-on-Modes-and-processes-of-ekyc-13th-Nov-English.pdf" },
      { title: "PM-KISAN — new farmer registration", href: "https://pmkisan.gov.in/RegistrationFormupdated.aspx" },
    ],
  },
];

export function getScheme(slug: string) {
  return schemes.find((scheme) => scheme.slug === slug);
}
