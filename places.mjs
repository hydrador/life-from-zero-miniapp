const central = [
  ["cafe", "Кафе", -6.35, 4],
  ["workshop", "Мастерская", 6.35, 4],
  ["school", "Лицей", -6.35, -3.8],
  ["work", "Бюро", 6.35, -3.8],
  ["shop", "Магазин", -6.35, -11.6],
  ["apartment", "Квартиры", 6.35, -11.6],
  ["repair", "Ремонт", -6.35, 52],
  ["books", "Книги", 6.35, 52],
  ["bakery", "Пекарня", -6.35, 36],
  ["flowers", "Цветы", 6.35, 36],
  ["pharmacy", "Аптека", -6.35, -36],
  ["coffee", "Кофе", 6.35, -36],
  ["bank", "Банк", -6.35, -52],
  ["flowers-north", "Цветы", 6.35, -52],
  ["library", "Библиотека", -6.35, -82],
  ["editorial", "Редакция", 6.35, -82],
  ["confectionery", "Кондитерская", -6.35, 82],
  ["post", "Почта", 6.35, 82],
];
const sideWest = ["Ремонт", "Книги", "Пекарня", "Салон", "Аптека", "Кофе"];
const sideEast = ["Парикмахерская", "Цветы", "Маркет", "Техника", "Банк", "Пекарня"];
const sideZ = [52, 36, 10, -10, -36, -52];

export const sights = [
  {id:"clock",label:"Уличные часы",address:"Западная площадь",doorX:-24.85,doorZ:0},
  {id:"fountain",label:"Фонтан",address:"Восточная площадь",doorX:23.65,doorZ:0},
  {id:"garden",label:"Северный сад",address:"Восточная улица · аллея",doorX:26.3,doorZ:-122},
];

export const places = [
  ...central.map(([id,label,doorX,doorZ],index)=>({id,label,street:"Центральный бульвар",address:`Центральный бульвар, ${4+index*2}`,doorX,doorZ})),
  ...sideZ.flatMap((doorZ,index)=>[
    {id:`west-${index+1}`,label:sideWest[index],street:"Западная улица",address:`Западная улица, ${3+index*2}`,doorX:-29.95,doorZ},
    {id:`east-${index+1}`,label:sideEast[index],street:"Восточная улица",address:`Восточная улица, ${3+index*2}`,doorX:29.95,doorZ},
  ]),
];

const activities={school:"Учёба",work:"Работа",apartment:"Дом"};
export function destinationName(p){
  return activities[p.id]?p.label+" · "+activities[p.id]:p.label;
}

export const placeDetails = {
  cafe: {description:"Загляни на смену или открой своё кафе, когда накопишь опыт и монеты.",action:"cafe",button:"Открыть кафе",image:"cafe",imageAlt:"Иллюстрация городского кафе"},
  workshop: {description:"Продолжи историю мастерской и помоги Мире собрать соседей.",action:"story",button:"Продолжить историю",image:"workshop",imageAlt:"Мастерская и рабочий стол"},
  school: {description:"Занятие помогает получить опыт и приблизиться к новой профессии.",action:"study",button:"Начать учёбу",image:"study",imageAlt:"Учебные материалы"},
  work: {description:"Возьми смену: получишь монеты и опыт, потратив энергию.",action:"work",button:"Выйти на смену",image:"work",imageAlt:"Рабочее место"},
  apartment: {description:"Отдохни до следующего игрового дня и восстанови всю энергию.",action:"rest",button:"Начать новый день",image:"rest",imageAlt:"Место для отдыха"},
  shop: {description:"Перекус восстановит до 10 энергии.",action:"snack",button:"Купить перекус · 8 монет",image:"cafe",imageAlt:"Перекус из магазина"},
  repair: {description:"Помоги мастеру с заказом и заработай за работу.",action:"work",button:"Взять заказ",image:"workshop",imageAlt:"Инструменты мастерской"},
  books: {description:"Выбери книгу и позанимайся самостоятельно.",action:"study",button:"Позаниматься",image:"study",imageAlt:"Книги для занятий"},
  bakery: {description:"Помоги пекарне с утренней сменой.",action:"work",button:"Взять смену",image:"cafe",imageAlt:"Городское кафе и выпечка"},
  flowers: {description:"Подготовь заказ для магазина цветов и получи оплату за смену.",action:"work",button:"Помочь с заказом",image:"work",imageAlt:"Рабочее место"},
  pharmacy: {description:"Купи аптечку и восстанови до 25 энергии.",action:"medicine",button:"Купить лекарство · 18 монет",image:"rest",imageAlt:"Аптека"},
  coffee: {description:"Кофе восстановит до 15 энергии.",action:"coffee",button:"Купить кофе · 10 монет",image:"cafe",imageAlt:"Кофе в городском кафе"},
  bank: {description:"Познакомься с банковскими услугами и потренируй финансовую грамотность.",action:"study",button:"Изучить финансы",image:"study",imageAlt:"Материалы для занятий"},
  "flowers-north": {description:"Помоги собрать букеты для городского заказа.",action:"work",button:"Собрать заказ",image:"work",imageAlt:"Рабочее место"},
  library: {description:"Выбери книгу и позанимайся в читальном зале.",action:"study",button:"Позаниматься",image:"study",imageAlt:"Книги для занятий"},
  editorial: {description:"Подготовь материал вместе с редакцией и получи опыт.",action:"study",button:"Подготовить материал",image:"study",imageAlt:"Материалы для занятий"},
  confectionery: {description:"Помоги кондитерской собрать заказ для соседей.",action:"work",button:"Взять заказ",image:"cafe",imageAlt:"Кафе и сладости"},
  post: {description:"Разбери корреспонденцию на почте и заработай за смену.",action:"work",button:"Взять смену",image:"work",imageAlt:"Рабочее место"},
};

for (const place of places) {
  if (placeDetails[place.id]) continue;
  const label = place.label.toLowerCase();
  if (label.includes("кофе")) placeDetails[place.id] = {...placeDetails.coffee};
  else if (label.includes("книги")) placeDetails[place.id] = {...placeDetails.books};
  else if (label.includes("аптека")) placeDetails[place.id] = {...placeDetails.pharmacy};
  else if (label.includes("банк")) placeDetails[place.id] = {...placeDetails.bank};
  else if (label.includes("техника")) placeDetails[place.id] = {description:"Разберись в новой технике и получи опыт.",action:"study",button:"Изучить ассортимент",image:"study",imageAlt:"Материалы для занятий"};
  else if (label.includes("салон") || label.includes("парикмахер")) placeDetails[place.id] = {description:"Запишись на стрижку. Отдых в салоне добавит до 15 энергии.",action:"salon_service",button:"Записаться · 20 монет",image:"rest",imageAlt:"Салон красоты"};
  else if (label.includes("маркет")) placeDetails[place.id] = {description:"Купи перекус и восстанови немного энергии.",action:"snack",button:"Купить перекус · 8 монет",image:"cafe",imageAlt:"Перекус из магазина"};
  else placeDetails[place.id] = {description:"Помоги заведению с работой и получи оплату за смену.",action:"work",button:"Взять смену",image:"work",imageAlt:"Рабочее место"};
}
