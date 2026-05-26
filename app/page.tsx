import Image from "next/image";
import Link from "next/link";
import { createMlbbClient } from "mlbb-sdk";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function Home() {
  const client = createMlbbClient({ lang: "th", defaultPageSize: 200 });
  let heroesList: any[] = [];
  try {
    const response = await client.mlbb.getHeroes();
    if (response?.data?.records) {
      heroesList = response.data.records.map((item: any) => ({
        id: item.data.hero_id,
        name: item.data.hero.data.name,
        // Use high-res painting if available, otherwise fallback
        image: item.data.painting || item.data.hero.data.head,
        role: item.data.hero.data.roadsortlabel?.[0] || "",
      }));
    }
  } catch (error) {
    console.error("Failed to fetch heroes:", error);
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 md:py-12">
      <div className="flex flex-col items-center justify-center space-y-4 text-center mb-12 mt-4">
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl md:text-6xl bg-clip-text text-transparent bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 drop-shadow-sm">
          Mobile Legends Heroes
        </h1>
        <p className="max-w-[600px] text-muted-foreground md:text-lg/relaxed lg:text-base/relaxed">
          ค้นหาฮีโร่ที่คุณชื่นชอบ ดูข้อมูลสถิติ สกิล และสกินสุดพิเศษได้ที่นี่
        </p>
      </div>

      {heroesList.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          ไม่สามารถโหลดข้อมูลฮีโร่ได้ กรุณาลองใหม่อีกครั้ง
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 lg:gap-5">
          {heroesList.map((hero) => (
            <Link key={hero.id} href={`/heroes/${hero.id}`}>
              <Card className="group relative overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_10px_30px_-10px_rgba(234,179,8,0.4)] border-white/5 bg-card/40 backdrop-blur-md">
                <CardContent className="p-0">
                  <div className="aspect-square relative w-full overflow-hidden bg-black/50">
                    {hero.image ? (
                      <img
                        src={hero.image}
                        alt={hero.name}
                        className="object-cover object-top w-full h-full transition-transform duration-700 ease-out group-hover:scale-110"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/30 text-sm">
                        No Image
                      </div>
                    )}
                    
                    {/* Dark gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-90 transition-opacity duration-300 group-hover:opacity-100" />
                    
                    {/* Content */}
                    <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5 transform transition-transform duration-300">
                      <h3 className="font-bold text-xl text-white drop-shadow-lg truncate mb-1.5">
                        {hero.name}
                      </h3>
                      {hero.role && (
                        <Badge variant="secondary" className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-xs shadow-sm backdrop-blur-md">
                          {hero.role}
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
