import { createMlbbClient } from "mlbb-sdk";

async function run() {
  const client = createMlbbClient({ lang: "th" });
  const response = await client.mlbb.getHero(88); // 88 is Ling, or Joy (Joy is 118)
  const hero = response.data.records[0].data.hero.data as any;
  console.log(JSON.stringify(hero.heroskin?.data, null, 2));
}

run();
