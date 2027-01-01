const SEASON_WHEEL_ITEMS=[
  {name:'Spring',icon:'🌷',color:'#a9dfa9'},
  {name:'Summer',icon:'☀️',color:'#ffd66b'},
  {name:'Fall',icon:'🍂',color:'#e9a064'},
  {name:'Winter',icon:'❄️',color:'#a9d8ee'}
];

function setupSeasonWheel(m){
  const wheel=setupChoiceWheel(m,{items:SEASON_WHEEL_ITEMS});
  m._boardGetState=()=>wheel.getState();
  m._boardSetState=saved=>wheel.setState(saved);
}
