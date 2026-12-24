'use strict';
// 动作由游戏自己管，不看系统的「动画效果」开关：系统关了动画，人物走路也得迈步。
// 想减少闪动的玩家到侠客行「周目」页里关。
const Motion={
  get matches(){try{return localStorage.getItem('jiechunlu-calm')==='1'}catch{return false}},
  set(on){try{localStorage.setItem('jiechunlu-calm',on?'1':'0')}catch{}},
  addEventListener(){}
};
