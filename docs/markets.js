"use strict";
const Markets = (() => {
  // DA-AMAS NCR averages, Nov 30 – Dec 6 2026. PHP per kg, litre or egg.
  const source = "https://www.da.gov.ph/wp-content/uploads/2026/12/Weekly-Average-Prices-November-30-December-6-2026.pdf";
  const ph = {
    chicken:199.61, "whole chicken":199.61, "pork belly":369.85, "pork shoulder":313.58,
    "beef brisket":450.05, egg:8.16, eggs:8.16, "large eggs":8.78, "large egg":8.78,
    garlic:149.60, onion:151.63, onions:151.63, "red onion":151.63, "white onion":138.49,
    ginger:181.43, "thumbs ginger":181.43, tomato:92.23, tomatoes:92.23, carrot:133.26, carrots:133.26,
    potato:156.17, potatoes:156.17, cabbage:90.21, squash:60.22, eggplant:89.84,
    "chinese eggplant":89.84, "green bell pepper":213.27, "red bell pepper":200.71,
    pechay:83.54, ampalaya:91.92, "bitter melon":91.92, sitaw:115.30, "string beans":115.30,
    sayote:49.46, chayote:49.46, celery:174.74, broccoli:153.33, cauliflower:179.74,
    "baguio beans":114.85, "green chili":124.74, "green chilies":124.74,
    sugar:81.26, "white sugar":81.26, "brown sugar":72.17, oil:101.96, "cooking oil":101.96,
    "coconut oil":149.58, "palm oil":101.96, rice:49.14, "glutinous rice":80.01,
    "mung beans":145.83, calamansi:139.56, mango:246.11, "saba bananas":67.05,
    tilapia:156.36, bangus:243.66, milkfish:243.66, squid:499.78, galunggong:309.17
  };
  const grams = {
    onion:71, onions:71, "red onion":71, "white onion":71, potato:91, potatoes:91,
    tomato:61, tomatoes:61, carrot:111, carrots:111, "thumbs ginger":15, calamansi:15,
    "green chili":8, "green chilies":8, "red bell pepper":170, "green bell pepper":170,
    "chinese eggplant":150, eggplant:150, ampalaya:220, sayote:350, chayote:350,
    mango:285, "saba bananas":120, tilapia:180, bangus:300, milkfish:300
  };
  const pantry = {"white vinegar":50, vinegar:50, "soy sauce":80, "fish sauce":100,
    "coconut milk":150, "coconut cream":190, "oyster sauce":160, salt:40,
    "ground black pepper":700, "whole peppercorn":700, "black pepper":700,
    "bay leaves":2,"dried bay leaves":2, "ground pork":340, "chicken breast":240};
  function units(name,unit) {
    if (/^(large )?eggs?$|^(dried )?bay leaves$/.test(name)) return unit==="pc"?1:null;
    if (unit==="g" || unit==="ml") return .001;
    if (unit==="pc") return grams[name] ? grams[name]/1000 : null;
    if (name==="garlic") return ({clove:.003,head:.045,tbsp:.009,tsp:.003})[unit] ?? null;
    if (/^(brown |white )?sugar$/.test(name)) return ({cup:.2,tbsp:.0125,tsp:.0042})[unit] ?? null;
    if (name==="salt") return ({tsp:.006,tbsp:.018,pinch:.0004})[unit] ?? null;
    if (/peppercorn|black pepper/.test(name)) return ({tsp:.0023,tbsp:.0069})[unit] ?? null;
    if (/rice$/.test(name)) return unit==="cup"?.185:null;
    if (/oil$|sauce$|vinegar$|^coconut (milk|cream)$/.test(name)) return ({cup:.24,tbsp:.015,tsp:.005})[unit] ?? null;
    return null;
  }
  function quote(item, country, factor, snapshots) {
    const name=item.name.trim().toLowerCase(), u=units(name,item.unit);
    if (/^(?:(?:cold|hot|warm|lukewarm|boiling|filtered|plain) )?water(?: for boiling the meat)?$/.test(name))
      return {price:0,label:"Water · excluded"};
    if (country==="PH" && Object.hasOwn(ph,name) && u!==null)
      return {price:ph[name]*u,label:"DA NCR estimate · Dec 2026"};
    if (country==="QA" && u!==null && ["onion","potato","chicken"].includes(name) && snapshots[name])
      return {price:snapshots[name].price*1000*u,label:"Qatar snapshot estimate · Nov 2026"};
    const base=item.base>0 && item.priceKnown!==false ? item.base :
      u!==null && Object.hasOwn(pantry,name) ? pantry[name]*u :
      u!==null && Object.hasOwn(ph,name) ? ph[name]*u : null;
    return base===null?null:{price:base*factor,label:country==="PH"?"Planning estimate":"Scaled estimate"};
  }
  function region(zone) {
    return ({"Asia/Manila":"PH","Asia/Qatar":"QA","Asia/Dubai":"AE","Asia/Riyadh":"SA","Europe/London":"GB"})[zone]
      || (/^Australia\//.test(zone)?"AU":/^America\/(Toronto|Vancouver|Winnipeg|Edmonton|Halifax|Regina|St_Johns)$/.test(zone)?"CA":
        /^America\/(New_York|Los_Angeles|Chicago|Denver|Phoenix|Anchorage|Detroit)$/.test(zone)?"US":null);
  }
  function detect(options,select,notify) {
    const fallback=region(Intl.DateTimeFormat().resolvedOptions().timeZone);
    const suggest=(key,method)=>{
      if(!key || !options[key]) return notify("Select your shopping country manually.");
      const market=options[key];
      if(confirm(method+" suggests "+market.name+". Use "+market.currency+" prices?")) select(key);
    };
    const fromZone=()=>suggest(fallback,"Device time zone");
    if(!navigator.geolocation || location.hostname==="appassets.androidplatform.net") return fromZone();
    navigator.geolocation.getCurrentPosition(({coords:{latitude:y,longitude:x}})=>{
      if(y>=24.47&&y<=26.2&&x>=50.72&&x<=51.65) return suggest("QA","Approximate location");
      if(y>=4.5&&y<=21.2&&x>=116.9&&x<=126.65&&!(y<7.5&&x<119.4)) return suggest("PH","Approximate location");
      fromZone();
    },fromZone,{timeout:7000,maximumAge:300000,enableHighAccuracy:false});
  }
  return {quote,region,detect,source};
})();
if(typeof module!=="undefined") module.exports=Markets;
