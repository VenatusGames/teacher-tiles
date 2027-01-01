const EDITABLE_TILE_HEADINGS={
  livepolls:'.wordcloud-heading',moodcheckin:'.wordcloud-heading',respond:'.wordcloud-heading',wordcloud:'.wordcloud-heading',
  thankfulturkey:'.thanksgiving-heading',
  wordoftheday:'.widget-title',
  quoteoftheday:'.widget-title',
  colorpicker:'.widget-title',
  rainbow:'.widget-title',
  meditation:'.meditation-title',rainbowbreath:'.meditation-title',
  noise:'.nm-heading',
  squishy:'.squishy-heading',
  countdown:'.countdown-heading',
  mysteryegg:'.board-tool-title',beehive:'.board-tool-title',allaboard:'.board-tool-title',constructionsite:'.board-tool-title',chickencoop:'.board-tool-title',bouncingballs:'.board-tool-title',volcano:'.board-tool-title',balloon:'.board-tool-title',wobblytower:'.board-tool-title',constellations:'.board-tool-title',
  fractionbars:'.board-tool-title',geoboard:'.board-tool-title',numberbonds:'.board-tool-title',rekenrek:'.board-tool-title',placevalue:'.board-tool-title',arrays:'.board-tool-title',protractor:'.board-tool-title',measuringcups:'.board-tool-title',solids:'.board-tool-title',longdivision:'.board-tool-title',probabilitybag:'.board-tool-title',
  magneticletters:'.board-tool-title',sentencebuilder:'.board-tool-title',phonicsboard:'.board-tool-title',syllablesplitter:'.board-tool-title',wordfamilies:'.board-tool-title',handwritingmodel:'.board-tool-title',
  solarsystem:'.board-tool-title',moonphases:'.board-tool-title',circuitbuilder:'.board-tool-title',microscope:'.board-tool-title',humanbody:'.board-tool-title',magnetlab:'.board-tool-title',
  timeline:'.board-tool-title',globe:'.board-tool-title',communitybuilder:'.board-tool-title',
  stationrotation:'.board-tool-title',firstthen:'.board-tool-title',materialsneeded:'.board-tool-title',mustdomaydo:'.board-tool-title',documentcamera:'.board-tool-title',
  choiceboard:'.board-tool-title',communicationboard:'.board-tool-title',popits:'.board-tool-title',texttospeech:'.board-tool-title',
  manipulativeclock:'.board-tool-title',pieslicer:'.board-tool-title',scale:'.board-tool-title',
  scoreboard:'.board-tool-title',qrcode:'.board-tool-title',pdf:'.board-tool-title',embed:'.board-tool-title',
  soundboxes:'.soundboxes-title',tenssticks:'.tens-heading',counters:'.counter-title',
  lavalamp:'.lava-heading',
  pumpkincarving:'.halloween-heading',pumpkinpatch:'.halloween-heading',trickortreat:'.halloween-heading',
  adventcalendar:'.advent-heading',dreidel:'.hanukkah-heading',menorah:'.hanukkah-heading',
  coinflip:'.coinflip-heading',
  spreadsheet:'.sheet-heading',
  sentenceexpansion:'.sentence-heading',
  reminders:'.reminders-heading',
  glitterjar:'.glitter-jar-heading',
  piano:'.widget-title',
  musicscore:'.widget-title',
  vocabulary:'.widget-title',
  visualdirections:'.widget-title',
  timestables:'.widget-title',
  google:'.widget-title',
  link:'.widget-title',
  dice:'.dice-module h2',
  fishtank:'.fish-heading h2',
  sleepymonster:'.sleepymonster-heading h2',
  quietcritters:'.quietcritters-heading h2',
  chime:'.widget-title',
  butterflygarden:'.butterflygarden-heading h2',
  seatingchart:'.seating-title',
  imagesearch:'.image-search-header h2',

  collections:'.collection-title',
  groupmaker:'.groupmaker-heading strong',
  lunchcount:'.lunchcount-heading strong',
  voting:'.voting-heading strong',
  ruler:'.ruler-header>div>span',
  calculator:'.calculator-header>span',
  grapher:'.grapher-header strong',
  tablemaker:'.table-maker-title',
  tallychart:'.tally-chart-title',
  periodictable:'.periodic-header strong',
  money:'.money-header strong:first-of-type',
  cvcword:'.cvcword-header>div>span:first-child',
  highfrequency:'.highfrequency-header>div>span:first-child',
  customflashcards:'.customflashcards-header>div>span:first-child',
  abc:'.abc-header>div>span:first-child',
  numberflashcards:'.number-flashcards-header>div>span:first-child',
  numberline:'.numberline-heading>span:first-child',
  hundredschart:'.hundreds-header>div>span:first-child',
  tenframes:'.tenframes-heading>span:first-child',
  dictionary:'.dictionary-header strong',
  translation:'.translation-title',
  attendance:'.attendance-title',
  livecaption:'.livecaption-title',
  voicememo:'.voicememo-title',
  worldmap:'.worldmap-title',usstates:'.worldmap-title',
  compass:'.compass-title',
  shapes:'.shapes-header>div>span:first-child',
  hangman:'.hangman-kicker',
  wordypuzzle:'.wordy-kicker',
  photobooth:'.photobooth-title',
  backgroundremover:'.backgroundremover-title',
  mirror:'.mirror-title',
  weather:'.weather-title',
  temperature:'.temperature-title'
};

const TILE_HEADING_VISIBILITY_SELECTORS={
  livepolls:'.wordcloud-heading',moodcheckin:'.wordcloud-heading',respond:'.wordcloud-heading',wordcloud:'.wordcloud-heading',
  cookafeast:'.progress-bar-title',
  ...EDITABLE_TILE_HEADINGS,
  essentialquestion:'.widget-title',
  popsiclesticks:'.popsicle-sticks-title',
  ambiencevideo:'.ambience-video-heading',
  lessonplannertile:'.lesson-plan-tile__header>div',
  visualschedule:'.visual-schedule-title'
};

function setupEditableTileHeading(m,type){
  const selector=EDITABLE_TILE_HEADINGS[type];
  if(!selector)return;
  const title=m.querySelector(selector);
  if(!title)return;
  const fallback=String(title.textContent||'Tile').replace(/\s+/g,' ').trim()||'Tile';
  title.contentEditable='true';
  title.dataset.textEditMode='double';
  title.classList.add('module-text-edit-target','editable-tile-heading');
  title.setAttribute('role','textbox');
  title.setAttribute('aria-label','Tile title');
  bindEditableModuleTitle(m,title,fallback);
}

function setupTileHeadingVisibility(m,type){
  const selector=TILE_HEADING_VISIBILITY_SELECTORS[type];
  if(!selector)return;
  const heading=m.querySelector(selector);
  if(!heading)return;
  window.TeacherTilesSettings?.addHeadingToggle?.(m,heading);
}
