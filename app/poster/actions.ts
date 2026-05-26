"use server";

import { createMlbbClient } from "mlbb-sdk";

export async function fetchAllHeroes() {
  const client = createMlbbClient({ lang: "th", defaultPageSize: 200 });
  try {
    const response = await client.mlbb.getHeroes();
    if (response?.data?.records) {
      return response.data.records.map((item: any) => ({
        id: item.data.hero_id,
        name: item.data.hero.data.name,
        image: item.data.painting || item.data.hero.data.head,
      }));
    }
    return [];
  } catch (error) {
    console.error("Error fetching heroes:", error);
    return [];
  }
}

export async function fetchHeroDetails(heroId: number) {
  const client = createMlbbClient({ lang: "th" });
  try {
    const response = await client.mlbb.getHero(heroId);
    if (response?.data?.records && response.data.records.length > 0) {
      const hero = response.data.records[0].data.hero.data as any;
      return {
        id: hero.heroid,
        name: hero.name,
        skins: [
          { name: "Default", head: hero.head, painting: hero.painting || hero.head_big || hero.head }
        ],
        painting: hero.painting || hero.head_big || hero.head,
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching hero details:", error);
    return null;
  }
}
