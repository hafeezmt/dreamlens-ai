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
  common: {
    cancel: "Cancel",
    close: "Close",
  },
  install: {
    action: "Install app",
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
    localInstalled: "On-device model installed",
    localLoading: "Loading on-device model…",
    localUnsupported: "On-device AI is not supported here",
    cloudModelUnsupported: "Cloud model may not accept images",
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
    describe: "Describe What I See",
    describeHint:
      "Captures the current view and starts describing it immediately.",
    describing: "Describing…",
    capturing: "Capturing…",
    switch: "Switch camera",
    flashOn: "Turn flash on",
    flashOff: "Turn flash off",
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
    upload: "Upload a photo",
    uploadHint:
      "Use an existing photo from this device if the camera is unavailable.",
    captured: "Photo captured. Analysing it now.",
    stopped: "Camera stopped.",
    switchUnavailable: "This device has only one camera.",
    continuousTitle: "Continuous scanning",
    continuousHint:
      "Use this only if you want DreamLens to look again at regular intervals.",
    continuousEnable: "Enable continuous scanning",
    continuousStart: "Start continuous scanning",
    continuousPause: "Pause scanning",
    continuousResume: "Resume scanning",
    continuousStop: "Stop scanning",
    continuousRunning:
      "Continuous scanning is on. A new photo is captured every {seconds} seconds.",
    continuousPaused: "Continuous scanning is paused.",
    continuousEvery: "Scan every",
    continuousSeconds: "{seconds} seconds",
    continuousDisclosure:
      "Each scan captures a new photo. When cloud AI is configured, every scan is uploaded to it. Press Stop at any time.",
    continuousLimit:
      "Continuous scanning stops automatically after {count} scans.",
    continuousCount: "Scans completed: {count}",
    continuousStarted: "Continuous scanning started.",
    continuousStopped: "Continuous scanning stopped.",
    continuousError:
      "Continuous scanning paused because a scan failed. Check the message and try again.",
  },
  photo: {
    readyTitle: "Describing your photo",
    readyText:
      "DreamLens is describing this photo now. If it is unclear, retake it and try again.",
    successTitle: "Photo described",
    describedText:
      "The description is ready. Listen to it or read it, then retake the photo if the view has changed.",
    errorTitle: "Photo not described",
    errorText:
      "No description was produced. Check the message, then try again or retake the photo.",
    analyse: "Describe again",
    analysing: "Describing…",
    retake: "Retake photo",
    retakeNow: "Cancel and retake photo",
    clear: "Clear photo",
    privacyNotice:
      "When cloud AI is used, this photo is sent to the configured cloud service. When the on-device model is used, the photo stays on this device. DreamLens does not store it.",
    cloudProcessing:
      "Sending this photo to the configured cloud AI service…",
    localProcessing:
      "Processing this photo on this device. The photo is not uploaded.",
    choosingProvider: "Choosing the best available AI provider…",
  },
  analysis: {
    heading: "AI description",
    emptyTitle: "No description yet",
    emptyText:
      "Start the camera and press Describe What I See. The description will appear here as text, and can be read aloud automatically.",
    emptyHint:
      "Tip: when speech is available, each new description is read aloud automatically.",
    loadingTitle: "Analysing your photo",
    loadingText:
      "This usually takes 10–30 seconds with free AI models. You can cancel and retake at any time.",
    loadingCloudTitle: "Cloud AI is describing your photo",
    loadingCloudText:
      "The photo is being sent to the configured cloud AI service. Free models often take 10–30 seconds, and some take longer.",
    loadingLocalTitle: "On-device AI is describing your photo",
    loadingLocalText:
      "The photo is being processed on this device. Nothing is uploaded, and this can take longer than cloud AI.",
    loadingChoosingTitle: "Choosing an AI provider",
    loadingChoosingText: "DreamLens is checking what is available on this device.",
    errorTitle: "The image could not be analysed",
    elapsed: "Waiting {seconds} seconds…",
    cancel: "Cancel analysis",
    cancelled: "Analysis cancelled.",
    providerCloud: "Cloud AI",
    providerLocal: "On-device AI",
    providerNone: "Not analysed",
    providerLabel: "Provider",
    modelLabel: "Model",
    copy: "Copy description",
    copied: "Description copied.",
    copyFailed: "The description could not be copied.",
    languageLabel: "Description language",
    localEnglishOnly:
      "The on-device model is English-only, so this description is in English. Install cloud AI for Hausa descriptions.",
    localNotice: "This description was generated on this device.",
    cloudNotice:
      "This description was generated by the configured cloud AI service.",
    retryAfter: "Try again in {seconds} seconds.",
    offlineNotice:
      "You are offline, so cloud analysis is unavailable. On-device analysis works only when the model has been installed on this device.",
    resultAnnouncement: "Description ready.",
  },
  voice: {
    heading: "Listen",
    listen: "Listen to description",
    pause: "Pause speaking",
    resume: "Resume speaking",
    stop: "Stop speaking",
    speaking: "Speaking…",
    paused: "Speech paused.",
    unsupported:
      "Speech playback is not supported in this browser. The description is still available as text.",
    noVoice:
      "A {language} voice is not installed on this device. The description will be read with the default voice.",
    stopped: "Speech stopped.",
    failed: "Speech could not be played. The description is still available as text.",
    rate: "Speaking speed",
    rateSlow: "Slow",
    rateNormal: "Normal",
    rateFast: "Fast",
    autoSpeak: "Read new descriptions aloud automatically",
    autoSpeakHint:
      "When enabled, each new description is spoken as soon as it is ready.",
    autoSpeakOn: "Automatic reading is on.",
    autoSpeakOff: "Automatic reading is off.",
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
      "On-device analysis is not installed yet. Open the on-device AI panel below to download the model once.",
    notOwner: "If you are not the site owner, please contact the person who set up this app.",
  },
  localModel: {
    heading: "On-device AI (optional)",
    intro:
      "Download a small vision model once to describe photos without internet. It runs entirely on this device and never sends the photo to a server.",
    sizeLabel: "Download size",
    sizeValue: "About {size}",
    modelLabel: "Model",
    languageLabel: "Description language",
    languagesValue: "English only",
    licenseLabel: "License",
    ramLabel: "Recommended memory",
    ramValue: "At least 4 GB (6 GB recommended)",
    storageLabel: "Free storage",
    storageUnknown: "Storage availability could not be checked.",
    downloadSource:
      "Downloaded from Hugging Face (huggingface.co) and verified on this device.",
    noAutoDownload: "Nothing is downloaded until you press Install.",
    statusChecking: "Checking installation…",
    statusNotInstalled: "Not installed.",
    statusInstalling: "Downloading and verifying the model…",
    statusVerifying: "Verifying the downloaded files…",
    statusInstalled:
      "Installed and verified. It loads when you describe a photo offline.",
    statusLoading:
      "Loading the model into memory. The first load can take a minute.",
    statusReady: "Ready for offline descriptions in English.",
    statusUnsupported: "This browser cannot run the on-device model.",
    statusError: "The on-device model is unavailable.",
    install: "Install on-device model",
    installing: "Installing…",
    cancel: "Cancel download",
    remove: "Remove model",
    removeConfirm: "Remove the on-device model and free its storage?",
    removed: "On-device model removed.",
    prepare: "Load and prepare",
    preparing: "Preparing…",
    verify: "Verify files",
    verifying: "Verifying…",
    verified: "All model files passed verification.",
    verificationFailed:
      "Some model files failed verification. Remove and reinstall the model.",
    progressLabel: "Model download progress",
    fileLabel: "File",
    bytesLabel: "{loaded} of {total}",
    englishOnly:
      "The on-device model describes images in English only. Hausa descriptions need cloud AI.",
    deviceWarning: "This device may be too limited for on-device AI: {reason}",
    docs: "Read the local AI setup guide",
    offlineReady: "Offline descriptions are available.",
    offlineInstalled:
      "The on-device model is installed. Photo descriptions can run without internet.",
    offlineMissing:
      "No on-device model is installed, so photo descriptions need internet or cloud AI.",
    offlineLoading: "The on-device model is loading…",
    offlineUnsupported:
      "This browser cannot run the on-device model, so photo descriptions need internet.",
    errors: {
      unsupported: "This browser cannot run the on-device model.",
      device_unsupported:
        "This device does not meet the minimum requirements for on-device AI.",
      insufficient_storage:
        "There is not enough free storage to install the model. Free some space and try again.",
      missing_runtime_assets:
        "The on-device runtime files are missing. Rebuild or reinstall the app, then try again.",
      network_error:
        "The model download was interrupted. Check your connection and try again.",
      integrity_failed:
        "A downloaded file failed its security check. Please remove the model and try again.",
      storage_error:
        "The browser could not use its storage for the model. Check that storage is allowed and try again.",
      cancelled: "Download cancelled.",
      local_model_error:
        "The on-device model could not be loaded. Please try again.",
    },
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
      "On-device analysis is not installed on this device. No image description was produced. Install the model once from the on-device AI panel, or use cloud analysis.",
    local_loading:
      "The on-device model is still loading. Please wait and try again.",
    local_model_error:
      "The on-device model could not be loaded. Please try again, reinstall the model, or use cloud analysis.",
    unknown: "Something went wrong and no description was produced. Please try again.",
  },
  how: {
    heading: "How it works",
    intro: "Three steps, with your privacy in mind.",
    step1Title: "Point and describe",
    step1Text:
      "Start the camera, then press Describe What I See. DreamLens captures the view and starts analysing immediately.",
    step2Title: "Cloud or on-device",
    step2Text:
      "DreamLens uses the configured cloud AI service when online. If you install the optional on-device model, descriptions can also run without internet.",
    step3Title: "Listen",
    step3Text:
      "Hear a short, practical description in English or Hausa, and read it on screen. The on-device model speaks English only.",
  },
  privacy: {
    heading: "Privacy and safety",
    body: "Photos are only uploaded after you press Describe What I See or start continuous scanning, and only to the AI provider configured by the site owner. DreamLens does not keep copies of your photos, and the app does not use analytics or advertising trackers.",
    localBody:
      "When the on-device model is used, the photo is processed inside your browser and is not uploaded.",
    limitations:
      "AI descriptions can be incomplete, inaccurate, or out of date. Never use DreamLens as a substitute for safe navigation, obstacle detection, or emergency guidance.",
  },
  footer: {
    builtFor: "Built for people who are blind or have low vision.",
    disclaimer:
      "Descriptions are generated by AI and may contain mistakes. Always use your own judgement and mobility aids.",
    resources: "Resources",
    cloudSetup: "Cloud AI setup",
    localSetup: "On-device AI setup",
    github: "Source code on GitHub",
  },
};

export type Dictionary = typeof en;

export const ha: Dictionary = {
  meta: {
    languageName: "Hausa",
    switchLanguage: "Harshen shafi",
  },
  common: {
    cancel: "Soke",
    close: "Rufe",
  },
  install: {
    action: "Shigar da manhaja",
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
    localInstalled: "An shigar da samfurin na'ura",
    localLoading: "Ana loda samfurin na'ura…",
    localUnsupported: "Ba a goyi bayan AI na na'ura a nan ba",
    cloudModelUnsupported: "Wataƙila samfurin girgije ba ya karɓar hotuna",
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
    describe: "Bayyana Abin da Nake Gani",
    describeHint:
      "Yana ɗaukar abin da ke gaban kamara kuma nan take ya fara bayyana shi.",
    describing: "Ana bayyanawa…",
    capturing: "Ana ɗaukar hoto…",
    switch: "Canja kamara",
    flashOn: "Kunna fitila",
    flashOff: "Kashe fitila",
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
    upload: "Loda hoto",
    uploadHint:
      "Yi amfani da hoton da ke cikin wannan na'urar idan kamara ba ta samuwa.",
    captured: "An ɗauki hoto. Ana nazarin sa yanzu.",
    stopped: "An dakatar da kamara.",
    switchUnavailable: "Wannan na'urar tana da kamara ɗaya kawai.",
    continuousTitle: "Ci gaba da dubawa",
    continuousHint:
      "Yi amfani da wannan kawai idan kana so DreamLens ya sake dubawa a tazara.",
    continuousEnable: "Kunna ci gaba da dubawa",
    continuousStart: "Fara ci gaba da dubawa",
    continuousPause: "Dakatar da dubawa",
    continuousResume: "Sake ci gaba da dubawa",
    continuousStop: "Tsayar da dubawa",
    continuousRunning:
      "Ci gaba da dubawa yana kunne. Ana ɗaukar sabon hoto duk bayan daƙiƙa {seconds}.",
    continuousPaused: "An dakatar da ci gaba da dubawa.",
    continuousEvery: "Duba kowace",
    continuousSeconds: "daƙiƙa {seconds}",
    continuousDisclosure:
      "Kowane dubawa yana ɗaukar sabon hoto. Idan an saita AI na girgije, ana aika kowane hoto zuwa gare shi. Danna Tsayar a kowane lokaci.",
    continuousLimit:
      "Ci gaba da dubawa yana tsayawa kai tsaye bayan dubawa {count}.",
    continuousCount: "Dubawa da aka kammala: {count}",
    continuousStarted: "An fara ci gaba da dubawa.",
    continuousStopped: "An tsayar da ci gaba da dubawa.",
    continuousError:
      "An dakatar da ci gaba da dubawa saboda dubawa ya kasa. Duba saƙon sannan sake gwadawa.",
  },
  photo: {
    readyTitle: "Ana bayyana hotonka",
    readyText:
      "DreamLens yana bayyana wannan hoton yanzu. Idan bai bayyana ba, sake ɗauka sannan sake gwadawa.",
    successTitle: "An bayyana hoton",
    describedText:
      "Bayanin ya shirya. Saurara ko karanta shi, sannan sake ɗaukar hoto idan yanayin ya canza.",
    errorTitle: "Ba a bayyana hoton ba",
    errorText:
      "Ba a samar da bayani ba. Duba saƙon, sannan sake gwadawa ko sake ɗaukar hoto.",
    analyse: "Sake bayyanawa",
    analysing: "Ana bayyanawa…",
    retake: "Sake ɗaukar hoto",
    retakeNow: "Soke sannan sake ɗaukar hoto",
    clear: "Share hoto",
    privacyNotice:
      "Idan an yi amfani da AI na girgije, ana aika wannan hoton zuwa AI ɗin da aka saita. Idan an yi amfani da samfurin na'ura, hoton yana kasancewa a wannan na'urar. DreamLens ba ya adana shi.",
    cloudProcessing: "Ana aika wannan hoton zuwa AI na girgije da aka saita…",
    localProcessing:
      "Ana nazarin wannan hoton a wannan na'urar. Ba a aika shi ko'ina.",
    choosingProvider: "Ana zaɓar AI mafi dacewa da ke akwai…",
  },
  analysis: {
    heading: "Bayanin AI",
    emptyTitle: "Babu bayani tukuna",
    emptyText:
      "Fara kamara sannan danna Bayyana Abin da Nake Gani. Bayanin zai bayyana a nan a matsayin rubutu, kuma ana iya karanta shi da murya kai tsaye.",
    emptyHint:
      "Shawara: idan murya tana samuwa, ana karanta kowane sabon bayani da murya kai tsaye.",
    loadingTitle: "Ana nazarin hotonka",
    loadingText:
      "Wannan yakan ɗauki daƙiƙa 10–30 da samfuran AI kyauta. Kana iya sokewa ka sake ɗauka a kowane lokaci.",
    loadingCloudTitle: "AI na girgije yana bayyana hotonka",
    loadingCloudText:
      "Ana aika hoton zuwa AI na girgije da aka saita. Samfuran kyauta sukan ɗauki daƙiƙa 10–30, wasu kuma fiye da haka.",
    loadingLocalTitle: "AI na na'ura yana bayyana hotonka",
    loadingLocalText:
      "Ana nazarin hoton a wannan na'urar. Ba a aika shi ko'ina, kuma yana iya ɗaukar lokaci fiye da AI na girgije.",
    loadingChoosingTitle: "Ana zaɓar AI",
    loadingChoosingText: "DreamLens yana duba abin da ke akwai a wannan na'urar.",
    errorTitle: "Ba a iya nazarin hoton ba",
    elapsed: "Ana jira daƙiƙa {seconds}…",
    cancel: "Soke nazari",
    cancelled: "An soke nazari.",
    providerCloud: "AI na girgije",
    providerLocal: "AI na na'ura",
    providerNone: "Ba a nazari ba",
    providerLabel: "Mai bayarwa",
    modelLabel: "Samfuri",
    copy: "Kwafi bayanin",
    copied: "An kwafi bayanin.",
    copyFailed: "Ba a iya kwafin bayanin ba.",
    languageLabel: "Harshen bayani",
    localEnglishOnly:
      "Samfurin na'ura yana bayyana hotuna cikin Turanci kawai, don haka wannan bayanin cikin Turanci ne. Shigar da AI na girgije don bayanin Hausa.",
    localNotice: "An samar da wannan bayanin a wannan na'urar.",
    cloudNotice:
      "An samar da wannan bayanin ta AI na girgije da aka saita.",
    retryAfter: "Sake gwadawa bayan daƙiƙa {seconds}.",
    offlineNotice:
      "Ba ka kan layi, don haka AI na girgije ba ya samuwa. AI na na'ura yana aiki ne kawai idan an shigar da samfurin a wannan na'urar.",
    resultAnnouncement: "Bayanin ya shirya.",
  },
  voice: {
    heading: "Saurara",
    listen: "Saurari bayanin",
    pause: "Dakatar da magana na ɗan lokaci",
    resume: "Ci gaba da magana",
    stop: "Dakatar da magana",
    speaking: "Ana magana…",
    paused: "An dakatar da magana na ɗan lokaci.",
    unsupported:
      "Wannan burauza ba ta goyi bayan karatun murya ba. Bayanin yana nan a matsayin rubutu.",
    noVoice:
      "Ba a shigar da muryar {language} a wannan na'urar ba. Za a karanta bayanin da muryar da ta kasance.",
    stopped: "An dakatar da magana.",
    failed: "Ba a iya kunna muryar ba. Bayanin yana nan a matsayin rubutu.",
    rate: "Saurin magana",
    rateSlow: "A hankali",
    rateNormal: "Na al'ada",
    rateFast: "Da sauri",
    autoSpeak: "Karanta sabbin bayanai da murya kai tsaye",
    autoSpeakHint:
      "Idan an kunna, ana karanta kowane sabon bayani da murya da zarar ya shirya.",
    autoSpeakOn: "Karatu da murya kai tsaye yana kunne.",
    autoSpeakOff: "Karatu da murya kai tsaye a kashe.",
  },
  language: {
    label: "Harshe",
    changedTo: "An canza harshen shafi zuwa {language}.",
  },
  setup: {
    title: "Nazarin AI na buƙatar saiti",
    cloudMissing:
      "Ba a saita nazarin girgije a wannan rukunin yanar gizo ba. Mai shafin dole ya saita DREAMLENS_AI_BASE_URL, DREAMLENS_AI_API_KEY, da DREAMLENS_AI_MODEL.",
    localMissing:
      "Ba a shigar da nazarin na'ura ba tukuna. Buɗe ɓangaren AI na na'ura da ke ƙasa don saukar da samfurin sau ɗaya.",
    notOwner: "Idan ba kai ne mai shafin ba, tuntuɓi wanda ya saita wannan manhaja.",
  },
  localModel: {
    heading: "AI na na'ura (na zaɓi)",
    intro:
      "Saukar da ƙaramin samfurin gani sau ɗaya don bayyana hotuna ba tare da intanet ba. Yana aiki gaba ɗaya a wannan na'urar kuma ba ya aika hoton zuwa uwar garke.",
    sizeLabel: "Girman saukewa",
    sizeValue: "Kusan {size}",
    modelLabel: "Samfuri",
    languageLabel: "Harshen bayani",
    languagesValue: "Turanci kawai",
    licenseLabel: "Lasisi",
    ramLabel: "Ƙwaƙwalwar da ake tavaliya",
    ramValue: "Aƙalla GB 4 (an fi son GB 6)",
    storageLabel: "Wurin ajiya kyauta",
    storageUnknown: "Ba a iya duba wadataccen ajiya ba.",
    downloadSource:
      "Ana saukarwa daga Hugging Face (huggingface.co) kuma ana tabbatarwa a wannan na'urar.",
    noAutoDownload: "Ba a saukar da komai sai ka danna Shigar.",
    statusChecking: "Ana duba shigarwa…",
    statusNotInstalled: "Ba a shigar da shi ba.",
    statusInstalling: "Ana saukarwa da tabbatar da samfurin…",
    statusVerifying: "Ana tabbatar da fayilolin da aka saukar…",
    statusInstalled:
      "An shigar da shi kuma an tabbatar. Yana lodawa lokacin da ka bayyana hoto ba tare da intanet ba.",
    statusLoading:
      "Ana loda samfurin cikin ƙwaƙwalwa. Lodawa ta farko na iya ɗaukar minti ɗaya.",
    statusReady: "A shirye don bayanin offline cikin Turanci.",
    statusUnsupported: "Wannan burauza ba za ta iya gudanar da samfurin na'ura ba.",
    statusError: "Samfurin na'ura ba ya samuwa.",
    install: "Shigar da samfurin na'ura",
    installing: "Ana shigarwa…",
    cancel: "Soke saukewa",
    remove: "Cire samfurin",
    removeConfirm: "Cire samfurin na'ura kuma a saki ajiyarsa?",
    removed: "An cire samfurin na'ura.",
    prepare: "Loda kuma shirya",
    preparing: "Ana shirya…",
    verify: "Tabbatar da fayiloli",
    verifying: "Ana tabbatarwa…",
    verified: "Duk fayilolin samfurin sun wuce tabbatarwa.",
    verificationFailed:
      "Wasu fayilolin samfurin sun kasa tabbatarwa. Cire sannan ka sake shigar da samfurin.",
    progressLabel: "Ci gaban saukar da samfurin",
    fileLabel: "Fayil",
    bytesLabel: "{loaded} cikin {total}",
    englishOnly:
      "Samfurin na'ura yana bayyana hotuna cikin Turanci kawai. Bayanin Hausa na buƙatar AI na girgije.",
    deviceWarning:
      "Wataƙila wannan na'urar ba ta isa AI na na'ura ba: {reason}",
    docs: "Karanta jagorar saitin AI na na'ura",
    offlineReady: "Bayanin offline yana samuwa.",
    offlineInstalled:
      "An shigar da samfurin na'ura. Ana iya bayyana hotuna ba tare da intanet ba.",
    offlineMissing:
      "Ba a shigar da samfurin na'ura ba, don haka bayanin hoto na buƙatar intanet ko AI na girgije.",
    offlineLoading: "Ana loda samfurin na'ura…",
    offlineUnsupported:
      "Wannan burauza ba za ta iya gudanar da samfurin na'ura ba, don haka bayanin hoto na buƙatar intanet.",
    errors: {
      unsupported: "Wannan burauza ba za ta iya gudanar da samfurin na'ura ba.",
      device_unsupported:
        "Wannan na'urar ba ta cika buƙatun AI na na'ura ba.",
      insufficient_storage:
        "Babu isasshen ajiya don shigar da samfurin. Saki wuri sannan sake gwadawa.",
      missing_runtime_assets:
        "Fayilolin runtime na na'ura sun ɓace. Sake gina ko sake shigar da manhajar, sannan sake gwadawa.",
      network_error:
        "An katse saukar da samfurin. Duba haɗinka sannan sake gwadawa.",
      integrity_failed:
        "Wani fayil da aka saukar ya kasa gwajin tsaro. Cire samfurin sannan sake gwadawa.",
      storage_error:
        "Burauza ba ta iya amfani da ajiyarta don samfurin. Tabbatar an ba da izinin ajiya sannan sake gwadawa.",
      cancelled: "An soke saukewa.",
      local_model_error:
        "Ba a iya loda samfurin na'ura ba. Sake gwadawa.",
    },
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
      "Ba a shigar da nazarin na'ura a wannan na'urar ba. Ba a samar da bayanin hoto ba. Shigar da samfurin sau ɗaya daga ɓangaren AI na na'ura, ko yi amfani da AI na girgije.",
    local_loading: "Ana loda samfurin na'ura. Jira sannan sake gwadawa.",
    local_model_error:
      "Ba a iya loda samfurin na'ura ba. Sake gwadawa, sake shigar da samfurin, ko yi amfani da AI na girgije.",
    unknown: "Wani abu ya faru kuma ba a samar da bayani ba. Sake gwadawa.",
  },
  how: {
    heading: "Yadda yake aiki",
    intro: "Matakai uku, tare da kiyaye sirrinka.",
    step1Title: "Nuna ka bayyana",
    step1Text:
      "Fara kamara, sannan danna Bayyana Abin da Nake Gani. DreamLens yana ɗaukar hoton nan take kuma ya fara nazari.",
    step2Title: "Girgije ko na'ura",
    step2Text:
      "DreamLens yana amfani da AI na girgije idan kana kan layi. Idan ka shigar da samfurin na'ura, zai iya bayyana hotuna ba tare da intanet ba.",
    step3Title: "Saurara",
    step3Text:
      "Ji bayani gajere kuma mai amfani cikin Turanci ko Hausa, ka kuma karanta shi a kan allo. Samfurin na'ura yana magana da Turanci kawai.",
  },
  privacy: {
    heading: "Sirri da aminci",
    body: "Ana aika hotuna ne kawai bayan ka danna Bayyana Abin da Nake Gani ko ka fara ci gaba da dubawa, kuma zuwa ga AI da mai shafin ya saita. DreamLens ba ya adana kwafin hotunanka, kuma manhajar ba ta amfani da bin diddigin talla ko nazari.",
    localBody:
      "Idan an yi amfani da samfurin na'ura, ana nazarin hoton a cikin burauzarka kuma ba a aika shi ko'ina.",
    limitations:
      "Bayanan AI na iya zama marasa cikawa, kuskure, ko tsofaffi. Kada ka taɓa amfani da DreamLens a madadin tafiya lafiya, gano cikas, ko jagorar gaggawa.",
  },
  footer: {
    builtFor: "An gina shi don mutanen da suka makanta ko masu raunin gani.",
    disclaimer:
      "AI ne ke samar da bayanin kuma yana iya ɗauke da kuskure. Koyaushe yi amfani da hukuncinka da kayan taimakon tafiya.",
    resources: "Abubuwan taimako",
    cloudSetup: "Saitin AI na girgije",
    localSetup: "Saitin AI na na'ura",
    github: "Lambar tushe a GitHub",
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
