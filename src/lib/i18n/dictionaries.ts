/*
 * Interface strings for DreamLens AI.
 *
 * The Hausa translation is a first-pass localisation and should be reviewed by a
 * native Hausa speaker before a public release. Keep both dictionaries in sync:
 * the `Dictionary` type below is derived from the English dictionary, so a
 * missing key in another language fails type checking.
 */

export const en = {
  meta: {
    languageName: "English",
    switchLanguage: "Interface language",
  },
  brand: {
    name: "DreamLens AI",
    tagline: "See the world through sound.",
  },
  nav: {
    skipToMain: "Skip to main content",
    howItWorks: "How it works",
    privacy: "Privacy",
  },
  hero: {
    eyebrow: "Visual accessibility assistant",
    title: "Understand what is in front of you.",
    intro:
      "Point your camera at a scene and DreamLens AI describes it in clear language. Listen to the description in English or Hausa.",
    disclaimer:
      "DreamLens is an assistive description tool. It is not a replacement for a cane, a guide dog, or other mobility aids.",
  },
  status: {
    regionLabel: "Application status",
    online: "Online",
    offline: "Offline",
    cameraOff: "Camera is off",
    ready: "Ready",
    cloudAvailable: "Cloud AI is configured",
    cloudUnavailable: "Cloud AI is not configured",
    localAvailable: "On-device AI is ready",
    localUnavailable: "On-device AI is unavailable",
    analysing: "Analysing image…",
    analysed: "Description ready",
    caption: "Current status",
  },
  camera: {
    heading: "Camera and photo",
    start: "Start camera",
    starting: "Starting camera…",
    stop: "Stop camera",
    capture: "Capture photo",
    switch: "Switch camera",
    previewLabel: "Live camera preview",
    photoLabel: "Captured photo",
    unsupported:
      "This browser does not support camera access. Try an up-to-date browser, or use another device.",
    insecure:
      "Camera access needs a secure connection. Open this site over HTTPS or on localhost.",
    permissionDenied:
      "Camera permission was denied. Allow camera access in your browser settings, then try again.",
    noCamera: "No camera was found on this device.",
    inUse: "The camera is being used by another app. Close it and try again.",
    cameraError: "The camera could not be started. Please try again.",
    captureFailed: "The photo could not be captured. Please try again.",
    captured: "Photo captured. You can now analyse it.",
    stopped: "Camera stopped.",
    switchUnavailable: "This device has only one camera.",
  },
  photo: {
    readyTitle: "Photo ready",
    readyText: "Analyse this photo to hear a description of the scene.",
    analyse: "Analyse image",
    analysing: "Analysing…",
    retake: "Retake photo",
    clear: "Clear photo",
    privacyNotice:
      "When you choose Analyse image, this photo is sent to the configured cloud AI service for processing. DreamLens does not store it.",
  },
  analysis: {
    heading: "AI description",
    emptyTitle: "No description yet",
    emptyText:
      "Capture a photo, then choose Analyse image. The description will appear here as text and can be read aloud.",
    loadingTitle: "Analysing your photo",
    loadingText: "This can take a few seconds. Please wait.",
    errorTitle: "The image could not be analysed",
    providerCloud: "Cloud AI",
    providerLocal: "On-device AI",
    providerNone: "Not analysed",
    languageLabel: "Description language",
    offlineNotice:
      "You are offline, so cloud analysis is unavailable. On-device analysis only works when a model has been installed on this device.",
    resultAnnouncement: "Description ready.",
  },
  voice: {
    heading: "Listen",
    listen: "Listen to description",
    stop: "Stop speaking",
    speaking: "Speaking…",
    unsupported:
      "Speech playback is not supported in this browser. The description is still available as text.",
    noVoice:
      "A {language} voice is not installed on this device. The description will be read with the default voice.",
    stopped: "Speech stopped.",
    failed: "Speech could not be played. The description is still available as text.",
  },
  language: {
    label: "Language",
    changedTo: "Interface language changed to {language}.",
  },
  setup: {
    title: "AI analysis needs configuration",
    cloudMissing:
      "Cloud analysis is not configured on this deployment. The site owner must set DREAMLENS_AI_BASE_URL, DREAMLENS_AI_API_KEY, and DREAMLENS_AI_MODEL.",
    localMissing:
      "On-device analysis is not available because no local model is installed.",
    notOwner: "If you are not the site owner, please contact the person who set up this app.",
  },
  errors: {
    ai_not_configured:
      "Image analysis is unavailable because no AI provider is configured. Please contact the site owner.",
    network_error:
      "The AI service could not be reached. Check your connection and try again.",
    provider_error:
      "The AI service returned an error and no description was produced. Please try again.",
    provider_timeout:
      "The AI service took too long to respond. Please try again.",
    rate_limited:
      "Too many requests were sent to the AI service. Wait a moment and try again.",
    image_too_large: "The photo is too large. Use a smaller photo and try again.",
    unsupported_type:
      "This photo format is not supported. Use a JPEG, PNG, or WebP image.",
    invalid_image:
      "The selected file is not a valid image. Choose a different photo.",
    local_unavailable:
      "On-device analysis is not available on this device. No image description was produced.",
    local_loading: "The on-device model is still loading. Please wait and try again.",
    local_model_error:
      "The on-device model could not be loaded. Please try again or use cloud analysis.",
    unknown: "Something went wrong and no description was produced. Please try again.",
  },
  how: {
    heading: "How it works",
    intro: "Three steps, with your privacy in mind.",
    step1Title: "Point and capture",
    step1Text: "Start the camera and capture what is around you, or use a photo you already have.",
    step2Title: "Analyse",
    step2Text:
      "DreamLens sends the photo to the configured cloud AI service, or uses an installed on-device model when you are offline.",
    step3Title: "Listen",
    step3Text: "Hear a short, practical description in English or Hausa, and read it on screen.",
  },
  privacy: {
    heading: "Privacy and safety",
    body: "Photos are only uploaded after you press Analyse image, and only to the AI provider configured by the site owner. DreamLens does not keep copies of your photos, and the app does not use analytics or advertising trackers.",
    limitations:
      "AI descriptions can be incomplete, inaccurate, or out of date. Never use DreamLens as a substitute for safe navigation, obstacle detection, or emergency guidance.",
  },
  footer: {
    builtFor: "Built for people who are blind or have low vision.",
    disclaimer:
      "Descriptions are generated by AI and may contain mistakes. Always use your own judgement and mobility aids.",
  },
} ;

export type Dictionary = typeof en;

export const ha: Dictionary = {
  meta: {
    languageName: "Hausa",
    switchLanguage: "Harshen shafi",
  },
  brand: {
    name: "DreamLens AI",
    tagline: "Gane duniya ta hanyar sauti.",
  },
  nav: {
    skipToMain: "Tsallake zuwa babban abun ciki",
    howItWorks: "Yadda yake aiki",
    privacy: "Sirri",
  },
  hero: {
    eyebrow: "Mataimakin fahimtar gani",
    title: "Fahimci abin da ke gabanka.",
    intro:
      "Nuna kamara ga wurin da kake, DreamLens AI zai bayyana shi cikin harshe mai sauƙi. Saurari bayanin cikin Turanci ko Hausa.",
    disclaimer:
      "DreamLens kayan aiki ne na bayanin hoto. Ba ya maye gurbin sanda, kare jagora, ko wata hanya ta tafiya.",
  },
  status: {
    regionLabel: "Yanayin manhaja",
    online: "Kana kan layi",
    offline: "Babu intanet",
    cameraOff: "Kamara a rufe",
    ready: "A shirye",
    cloudAvailable: "An saita AI na girgije",
    cloudUnavailable: "Ba a saita AI na girgije ba",
    localAvailable: "AI na na'ura a shirye",
    localUnavailable: "AI na na'ura ba ya samuwa",
    analysing: "Ana nazarin hoto…",
    analysed: "Bayanin ya shirya",
    caption: "Yanayin yanzu",
  },
  camera: {
    heading: "Kamara da hoto",
    start: "Fara kamara",
    starting: "Ana kunna kamara…",
    stop: "Dakatar da kamara",
    capture: "Ɗauki hoto",
    switch: "Canja kamara",
    previewLabel: "Kallon kai tsaye na kamara",
    photoLabel: "Hoton da aka ɗauka",
    unsupported:
      "Wannan burauza ba ta goyi bayan kamara ba. Gwada burauza mai sabuntawa, ko wata na'ura.",
    insecure:
      "Kamara na buƙatar haɗi mai tsaro. Buɗe wannan shafi ta HTTPS ko localhost.",
    permissionDenied:
      "An hana izinin kamara. Ba da izini a cikin saitunan burauza, sannan sake gwadawa.",
    noCamera: "Ba a sami kamara a wannan na'urar ba.",
    inUse: "Wata manhaja tana amfani da kamara. Rufe ta sannan sake gwadawa.",
    cameraError: "Ba a iya kunna kamara ba. Sake gwadawa.",
    captureFailed: "Ba a iya ɗaukar hoton ba. Sake gwadawa.",
    captured: "An ɗauki hoto. Yanzu za ka iya nazarin sa.",
    stopped: "An dakatar da kamara.",
    switchUnavailable: "Wannan na'urar tana da kamara ɗaya kawai.",
  },
  photo: {
    readyTitle: "Hoto ya shirya",
    readyText: "Nazari wannan hoton don jin bayanin wurin.",
    analyse: "Yi nazarin hoto",
    analysing: "Ana nazari…",
    retake: "Sake ɗaukar hoto",
    clear: "Share hoto",
    privacyNotice:
      "Idan ka zaɓi nazarin hoto, ana aika hoton zuwa AI na girgije da aka saita. DreamLens ba ya adana shi.",
  },
  analysis: {
    heading: "Bayanin AI",
    emptyTitle: "Babu bayani tukuna",
    emptyText:
      "Ɗauki hoto, sannan zaɓi nazarin hoto. Bayanin zai bayyana a nan a matsayin rubutu kuma ana iya karanta shi da murya.",
    loadingTitle: "Ana nazarin hotonka",
    loadingText: "Wannan na iya ɗaukar ƴan daƙiƙa. Don Allah jira.",
    errorTitle: "Ba a iya nazarin hoton ba",
    providerCloud: "AI na girgije",
    providerLocal: "AI na na'ura",
    providerNone: "Ba a nazari ba",
    languageLabel: "Harshen bayani",
    offlineNotice:
      "Ba ka kan layi, don haka AI na girgije ba ya samuwa. AI na na'ura yana aiki ne kawai idan an shigar da samfuri a wannan na'urar.",
    resultAnnouncement: "Bayanin ya shirya.",
  },
  voice: {
    heading: "Saurara",
    listen: "Saurari bayanin",
    stop: "Dakatar da magana",
    speaking: "Ana magana…",
    unsupported:
      "Wannan burauza ba ta goyi bayan karatun murya ba. Bayanin yana nan a matsayin rubutu.",
    noVoice:
      "Ba a shigar da muryar {language} a wannan na'urar ba. Za a karanta bayanin da muryar da ta kasance.",
    stopped: "An dakatar da magana.",
    failed: "Ba a iya kunna muryar ba. Bayanin yana nan a matsayin rubutu.",
  },
  language: {
    label: "Harshe",
    changedTo: "An canza harshen shafi zuwa {language}.",
  },
  setup: {
    title: "Nazarin AI na buƙatar saiti",
    cloudMissing:
      "Ba a saita nazarin girgije a wannan rukunin yanar gizo ba. Mai shafin dole ya saita DREAMLENS_AI_BASE_URL, DREAMLENS_AI_API_KEY, da DREAMLENS_AI_MODEL.",
    localMissing: "AI na na'ura ba ya samuwa saboda ba a shigar da samfuri ba.",
    notOwner: "Idan ba kai ne mai shafin ba, tuntuɓi wanda ya saita wannan manhaja.",
  },
  errors: {
    ai_not_configured:
      "Nazarin hoto ba ya samuwa saboda ba a saita wani AI ba. Don Allah tuntuɓi mai shafin.",
    network_error:
      "Ba a iya isa ga AI ba. Duba haɗinka sannan sake gwadawa.",
    provider_error:
      "AI ya dawo da kuskure kuma ba a samar da bayani ba. Sake gwadawa.",
    provider_timeout: "AI ya ɗauki lokaci mai tsawo. Sake gwadawa.",
    rate_limited:
      "An aika buƙatu da yawa zuwa AI. Jira kaɗan sannan sake gwadawa.",
    image_too_large: "Hoton ya yi girma. Yi amfani da ƙaramin hoto sannan sake gwadawa.",
    unsupported_type:
      "Ba a goyi bayan wannan nau'in hoto ba. Yi amfani da JPEG, PNG, ko WebP.",
    invalid_image:
      "Fayil ɗin da ka zaɓa ba hoto mai inganci ba ne. Zaɓi wani hoto.",
    local_unavailable:
      "Nazarin na'ura ba ya samuwa a wannan na'urar. Ba a samar da bayanin hoto ba.",
    local_loading: "Ana shigar da samfurin na'ura. Jira sannan sake gwadawa.",
    local_model_error:
      "Ba a iya shigar da samfurin na'ura ba. Sake gwadawa ko yi amfani da AI na girgije.",
    unknown: "Wani abu ya faru kuma ba a samar da bayani ba. Sake gwadawa.",
  },
  how: {
    heading: "Yadda yake aiki",
    intro: "Matakai uku, tare da kiyaye sirrinka.",
    step1Title: "Nuna ka ɗauki hoto",
    step1Text: "Fara kamara ka ɗauki abin da ke kewaye da kai, ko yi amfani da hoton da kake da shi.",
    step2Title: "Yi nazari",
    step2Text:
      "DreamLens na aika hoton zuwa AI na girgije da aka saita, ko kuma yin amfani da samfurin na'ura idan ba ka kan layi.",
    step3Title: "Saurara",
    step3Text: "Ji bayani gajere kuma mai amfani cikin Turanci ko Hausa, ka kuma karanta shi a kan allo.",
  },
  privacy: {
    heading: "Sirri da aminci",
    body: "Ana aika hotuna ne kawai bayan ka danna nazarin hoto, kuma zuwa ga AI da mai shafin ya saita. DreamLens ba ya adana kwafin hotunanka, kuma manhajar ba ta amfani da bin diddigin talla ko nazari.",
    limitations:
      "Bayanan AI na iya zama marasa cikawa, kuskure, ko tsofaffi. Kada ka taɓa amfani da DreamLens a madadin tafiya lafiya, gano cikas, ko jagorar gaggawa.",
  },
  footer: {
    builtFor: "An gina shi don mutanen da suka makanta ko masu raunin gani.",
    disclaimer:
      "AI ne ke samar da bayanin kuma yana iya ɗauke da kuskure. Koyaushe yi amfani da hukuncinka da kayan taimakon tafiya.",
  },
};

export const dictionaries: Record<"en" | "ha", Dictionary> = { en, ha };

/** Replace `{name}` placeholders in a translated string. */
export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}
