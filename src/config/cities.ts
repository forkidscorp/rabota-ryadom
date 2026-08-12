export type City = { slug: string; name: string };

export const cities: City[] = [
  { slug: "moscow", name: "Москва" },
  { slug: "saint-petersburg", name: "Санкт-Петербург" },
  { slug: "novosibirsk", name: "Новосибирск" },
  { slug: "yekaterinburg", name: "Екатеринбург" },
  { slug: "kazan", name: "Казань" },
  { slug: "nizhny-novgorod", name: "Нижний Новгород" },
  { slug: "krasnoyarsk", name: "Красноярск" },
  { slug: "chelyabinsk", name: "Челябинск" },
  { slug: "samara", name: "Самара" },
  { slug: "ufa", name: "Уфа" },
  { slug: "rostov-on-don", name: "Ростов-на-Дону" },
  { slug: "krasnodar", name: "Краснодар" },
  { slug: "omsk", name: "Омск" },
  { slug: "voronezh", name: "Воронеж" },
  { slug: "perm", name: "Пермь" },
  { slug: "volgograd", name: "Волгоград" },
  { slug: "tyumen", name: "Тюмень" },
  { slug: "irkutsk", name: "Иркутск" },
  { slug: "barnaul", name: "Барнаул" },
  { slug: "tomsk", name: "Томск" },
  { slug: "kemerovo", name: "Кемерово" },
  { slug: "saratov", name: "Саратов" },
  { slug: "vladivostok", name: "Владивосток" },
  { slug: "khabarovsk", name: "Хабаровск" },
];

export function resolveCity(value?: string | null): City | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLocaleLowerCase("ru");
  return cities.find(
    (city) =>
      city.slug.toLocaleLowerCase("ru") === normalized ||
      city.name.toLocaleLowerCase("ru") === normalized,
  );
}
