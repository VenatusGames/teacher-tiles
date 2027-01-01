// The menu owns availability and metadata. These callbacks only wire up a
// cloned template. Resolve each implementation at use time, after scripts load.
// Some widgets build their controls during setup. Others expect them to be
// bound first, so preserve both initialization phases.
const setupBeforeClassroomControls=Object.freeze({
  __proto__:null,
  backgroundremover: m => { setupBoardPhotoDrop(); window.TeacherTilesBackgroundRemover.setup(m); },
  butterflygarden: m => window.TeacherTilesButterflyGarden.setup(m),
  chime: m => window.TeacherTilesChime.setup(m),
  colorpicker: m => window.TeacherTilesColorpicker.setup(m),
  dice: m => window.TeacherTilesDice.setup(m),
  essentialquestion: m => window.TeacherTilesEssentialQuestion.setup(m),
  fishtank: m => window.TeacherTilesFishTank.setup(m),
  flyswat: m => window.TeacherTilesFlySwat.setup(m),
  glitterjar: m => window.TeacherTilesGlitterJar.setup(m),
  google: m => window.TeacherTilesGoogle.setup(m),
  link: m => window.TeacherTilesLink.setup(m),
  meditation: m => window.TeacherTilesMeditation.setup(m),
  musicscore: m => window.TeacherTilesMusicscore.setup(m),
  piano: m => window.TeacherTilesPiano.setup(m),
  popsiclesticks: m => window.TeacherTilesPopsicleSticks.setup(m),
  presentation: m => window.TeacherTilesPresentationTile.setup(m),
  quietcritters: m => window.TeacherTilesQuietCritters.setup(m),
  quoteoftheday: m => window.TeacherTilesQuoteOfTheDay.setup(m),
  rainbow: m => window.TeacherTilesRainbow.setup(m),
  rainbowbreath: m => window.TeacherTilesMeditation.setup(m),
  reminders: m => window.TeacherTilesReminders.setup(m),
  respond: m => window.TeacherTilesWordCloud.setup(m),
  richtext: m => window.TeacherTilesRichText.setup(m),
  seatingchart: m => window.TeacherTilesSeating.setup(m),
  sentenceexpansion: m => window.TeacherTilesSentenceExpansion.setup(m),
  sleepymonster: m => window.TeacherTilesSleepyMonster.setup(m),
  spreadsheet: m => window.TeacherTilesSpreadsheet.setup(m),
  timestables: m => window.TeacherTilesTimesTables.setup(m),
  transitionbell: m => window.TeacherTilesTransitionBell.setup(m),
  venndiagram: m => window.TeacherTilesVennDiagrams.setup(m),
  visualdirections: m => window.TeacherTilesVisualDirections.setup(m),
  vocabulary: m => window.TeacherTilesVocabulary.setup(m),
  wordcloud: m => window.TeacherTilesWordCloud.setup(m),
  wordoftheday: m => window.TeacherTilesWordOfTheDay.setup(m),
  wordweb: m => window.TeacherTilesWordWeb.setup(m)
});

const setupAfterClassroomControls=Object.freeze({
  __proto__:null,
  abc: m => setupABC(m),
  adventcalendar: m => window.TeacherTilesAdvent.setup(m),
  ambiencevideo: m => setupAmbienceVideo(m),
  attendance: m => setupAttendance(m),
  boombox: m => window.TeacherTilesSoundscapes.setup(m),
  calculator: m => setupCalculator(m),
  calendar: m => setupCalendar(m),
  christmascarols: m => window.TeacherTilesChristmasCarols.setup(m),
  christmastimer: m => setupTimer(m),
  christmastree: m => window.TeacherTilesChristmasTree.setup(m),
  classmeter: m => setupClassMeter(m),
  classroomjobs: m => window.TeacherTilesClassroomJobs.setup(m),
  clock: m => setupClock(m),
  coinflip: m => window.TeacherTilesCoinFlip.setup(m),
  collections: m => setupCollections(m),
  compass: m => setupCompass(m),
  cookafeast: m => TeacherTilesThanksgiving.setupFeast(m),
  countdown: m => window.TeacherTilesCountdown.setup(m),
  counters: m => setupCounters(m),
  customflashcards: m => setupCustomFlashcards(m),
  cvcword: m => setupCVCWord(m),
  date: m => setupDate(m),
  dictionary: m => setupDictionary(m),
  draw: m => setupDraw(m),
  egghatching: m => window.TeacherTilesGrowthRewards.setup(m),
  embed: m => window.TeacherTilesUrlTile.setup(m),
  flowerpots: m => window.TeacherTilesGrowthRewards.setup(m),
  grapher: m => setupGrapher(m),
  groupmaker: m => setupGroupMaker(m),
  halloweentimer: m => setupTimer(m),
  hangman: m => setupHangman(m),
  highfrequency: m => setupHighFrequencyWords(m),
  hundredschart: m => setupHundredsChart(m),
  image: m => setupImage(m),
  imagesearch: m => window.TeacherTilesImageSearch.setup(m),
  interactive: m => setupHourglass(m),
  lavalamp: m => window.TeacherTilesLavaLamp.setup(m),
  lessonplannertile: m => setupLessonPlannerTile(m),
  livecaption: m => setupLiveCaption(m),
  lunchcount: m => setupLunchCount(m),
  magnifier: m => setupMagnifier(m),
  manipulativeclock: m => window.TeacherTilesPracticeClock.setup(m),
  meter: m => TeacherTilesMeter.setup(m),
  minesweeper: m => setupMinesweeper(m),
  mirror: m => setupMirror(m),
  money: m => setupMoney(m),
  noise: m => window.TeacherTilesNoiseMeter.setup(m),
  numberflashcards: m => setupNumberFlashcards(m),
  numberline: m => setupNumberLine(m),
  patternmaker: m => setupPatternMaker(m),
  pbisconsole: m => setupPbisConsole(m),
  pdf: m => window.TeacherTilesPdf.setup(m),
  periodictable: m => setupPeriodicTable(m),
  photobooth: m => setupPhotobooth(m),
  pieslicer: m => window.TeacherTilesPieSlicer.setup(m),
  prizeboard: m => setupPrizeBoard(m),
  progressbar: m => setupProgressBar(m),
  pumpkincarving: m => window.TeacherTilesPumpkinCarving.setup(m),
  pumpkinpatch: m => window.TeacherTilesPumpkinPatch.setup(m),
  punchcards: m => setupPunchcards(m),
  qrcode: m => window.TeacherTilesUrlTile.setup(m),
  racer: m => setupRacer(m),
  robothfw: m => setupRobotHfw(m),
  ruler: m => setupRuler(m),
  santaslist: m => window.TeacherTilesSantasList.setup(m),
  scale: m => window.TeacherTilesScale.setup(m),
  scoreboard: m => window.TeacherTilesScoreboard.setup(m),
  seasonwheel: m => setupSeasonWheel(m),
  shapemanipulatives: m => setupShapeManipulatives(m),
  shapes: m => setupShapes(m),
  soundboxes: m => window.TeacherTilesSoundBoxes.setup(m),
  spinner: m => setupSpinner(m),
  squishy: m => window.TeacherTilesSquishy.setup(m),
  starchart: m => setupStarChart(m),
  sticky: m => setupSticky(m),
  stoplight: m => setupStoplight(m),
  stopwatch: m => setupStopwatch(m),
  tablemaker: m => setupTableMaker(m),
  tallychart: m => setupTallyChart(m),
  temperature: m => setupTemperature(m),
  tenframes: m => setupTenFrames(m),
  tensblock: m => window.TeacherTilesTensSticks.setupBlock(m),
  tenssticks: m => window.TeacherTilesTensSticks.setup(m),
  textbubble: m => setupTextBubble(m),
  thankfulturkey: m => TeacherTilesThanksgiving.setupTurkey(m),
  thanksgivingtimer: m => setupTimer(m),
  timer: m => setupTimer(m),
  todo: m => setupTodo(m),
  translation: m => setupTranslation(m),
  trickortreat: m => window.TeacherTilesTrickOrTreat.setup(m),
  usstates: m => setupWorldMap(m),
  visualschedule: m => setupVisualSchedule(m),
  voicememo: m => setupVoiceMemo(m),
  voting: m => setupVoting(m),
  weather: m => setupWeather(m),
  weatherwheel: m => setupWeatherWheel(m),
  windowshare: m => setupWindowShare(m),
  wordypuzzle: m => setupWordyPuzzle(m),
  worldmap: m => setupWorldMap(m),
  writinglines: m => setupWritingLines(m),
  youtube: m => setupYoutube(m)
});

function setupModuleByType(m,type){
  setupCommon(m);
  if(window.TeacherTilesChoice.isChoice(type))TeacherTilesChoice.setup(m);
  setupBeforeClassroomControls[type]?.(m);
  if(m.classList.contains('classroom-widget')||['dice','seatingchart','fishtank','sleepymonster','quietcritters','butterflygarden','backgroundremover','boombox'].includes(type))setupClassroomTileControls(m);

  // Families share one implementation across multiple templates.
  if(m.classList.contains('sound-scene'))window.TeacherTilesSoundScenes.setup(m,type);
  if(m.classList.contains('math-lab'))window.TeacherTilesMath.setup(m,type);
  if(m.classList.contains('literacy-lab'))window.TeacherTilesLiteracy.setup(m,type);
  if(m.classList.contains('science-lab'))window.TeacherTilesScience.setup(m,type);
  if(m.classList.contains('geography-lab'))window.TeacherTilesGeography.setup(m,type);
  if(m.classList.contains('classroom-widgets'))window.TeacherTilesClassroom.setup(m,type);
  if(window.TeacherTilesHanukkah.types.has(type))TeacherTilesHanukkah.setup(m);
  setupAfterClassroomControls[type]?.(m);
  setupTilePresentationControls(m,type);
  window.TeacherTilesMathControls.setup(m);
}

// Shared native tile appearance and settings initialization for board and slide hosts.
function setupTilePresentationControls(m,type){
  window.TeacherTilesFlashcardNavigation?.setup(m);
  setupTileAudioSettings(m,type);
  setupEditableTileHeading(m,type);
  window.TeacherTilesAppearance.setup(m,{fonts:FONT_OPTIONS,onChange:m._presentationChanged||notifyBoardChanged});
  setupTileHeadingVisibility(m,type);
  if(!m.dataset.presentationEmbedded)window.TeacherTilesSkins.setup(m,{catalog:TILE_SKIN_CATALOG,owned:tileSkinIsOwned,apply:applyTileSkinToModule});
}
