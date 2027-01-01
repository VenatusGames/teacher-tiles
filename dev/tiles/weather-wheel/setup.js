const WEATHER_WHEEL_ITEMS=[
  {name:'Sunny',icon:'☀️',color:'#ffd66b'},
  {name:'Partly cloudy',icon:'🌤️',color:'#bcdff4'},
  {name:'Cloudy',icon:'☁️',color:'#b8c3d1'},
  {name:'Rainy',icon:'🌧️',color:'#77b6df'},
  {name:'Stormy',icon:'⛈️',color:'#8b82b8'},
  {name:'Snowy',icon:'🌨️',color:'#d8edf7'},
  {name:'Windy',icon:'💨',color:'#9bd8d0'},
  {name:'Foggy',icon:'🌫️',color:'#c8ced3'}
];

function setupWeatherWheel(m){
  const wheel=setupChoiceWheel(m,{items:WEATHER_WHEEL_ITEMS});
  m._boardGetState=()=>wheel.getState();
  m._boardSetState=saved=>wheel.setState(saved);
}
