import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createMlbbClient } from "mlbb-sdk";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function HeroDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const heroId = parseInt(params.id, 10);
  const client = createMlbbClient({ lang: "th" });

  let hero: any = null;
  let combos: any = null;
  let trends: any = null;
  
  try {
    const [heroRes, combosRes, trendsRes] = await Promise.all([
      client.mlbb.getHero(heroId).catch(() => null),
      client.mlbb.getHeroSkillCombos(heroId).catch(() => null),
      client.mlbb.getHeroTrends(heroId, { pastDays: 7 }).catch(() => null)
    ]);

    if (heroRes?.data?.records && heroRes.data.records.length > 0) {
      hero = (heroRes.data.records[0].data as any).hero.data;
      hero.relation = (heroRes.data.records[0].data as any).relation; // Add relation
    }
    if (combosRes?.data?.records && combosRes.data.records.length > 0) {
      combos = combosRes.data.records[0].data;
    }
    if (trendsRes?.data?.records && trendsRes.data.records.length > 0) {
      const winRateList = trendsRes.data.records[0].data.win_rate;
      if (winRateList && winRateList.length > 0) {
        trends = winRateList[0]; // Get the latest day stats
      }
    }
  } catch (error) {
    console.error("Failed to fetch hero details:", error);
  }

  if (!hero) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">ไม่พบข้อมูลฮีโร่</h2>
        <Link href="/" className="text-primary hover:underline">
          กลับสู่หน้าหลัก
        </Link>
      </div>
    );
  }

  // extract background image
  const bgImage = hero.painting || hero.head_big || hero.head;
  const skills = hero.heroskilllist?.data?.skill || [];
  const skins = hero.heroskin?.data || [];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Hero Banner Section */}
      <div className="relative w-full h-[40vh] md:h-[50vh] lg:h-[60vh] overflow-hidden">
        {bgImage && (
          <img
            src={bgImage}
            alt={hero.name}
            className="w-full h-full object-cover object-top"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        
        <div className="absolute top-6 left-6 z-10">
          <Link href="/">
            <Badge variant="outline" className="bg-black/40 text-white hover:bg-black/60 backdrop-blur-md border-white/20 px-5 py-2.5 text-sm flex items-center gap-2 transition-all hover:scale-105">
              <ArrowLeft className="w-4 h-4" />
              กลับไปหน้าฮีโร่
            </Badge>
          </Link>
        </div>

        <div className="absolute bottom-0 left-0 w-full p-8 md:p-12 lg:p-16 z-10">
          <div className="container max-w-5xl mx-auto">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white drop-shadow-[0_5px_15px_rgba(0,0,0,0.5)] mb-4 tracking-tight">
              {hero.name}
            </h1>
            <div className="flex flex-wrap gap-3 mb-2">
              {hero.roadsortlabel?.map((role: string, i: number) => role && (
                <Badge key={i} className="bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30 text-sm py-1 px-4 shadow-xl backdrop-blur-sm">
                  {role}
                </Badge>
              ))}
              {hero.speciality?.map((spec: string, i: number) => spec && (
                <Badge key={`spec-${i}`} variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/50 hover:bg-blue-500/30 text-sm py-1 px-4 shadow-xl backdrop-blur-sm">
                  {spec}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container max-w-5xl mx-auto px-4 py-12 -mt-8 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
          
          {/* Left Column: Story & Info */}
          <div className="lg:col-span-4 space-y-8">
            <Card className="bg-card/60 backdrop-blur-xl border-white/10 shadow-2xl overflow-hidden">
              <CardHeader className="bg-white/5 border-b border-white/5 pb-4">
                <CardTitle className="text-2xl font-bold text-amber-400">เนื้อเรื่อง</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <p className="text-muted-foreground leading-loose text-base">
                  {hero.story || "ไม่มีข้อมูลเนื้อเรื่องสำหรับฮีโร่ตัวนี้"}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-card/60 backdrop-blur-xl border-white/10 shadow-2xl overflow-hidden">
              <CardHeader className="bg-white/5 border-b border-white/5 pb-4">
                <CardTitle className="text-2xl font-bold text-amber-400">ข้อมูลเพิ่มเติม</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-5 text-base">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <span className="text-muted-foreground">ระดับความยาก</span>
                  <span className="font-bold text-foreground text-lg">{hero.difficulty || "-"}</span>
                </div>
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <span className="text-muted-foreground">สายการอัปสกิล</span>
                  <span className="font-bold text-foreground text-lg">{hero.recommendlevellabel || "-"}</span>
                </div>
                {trends && (
                  <>
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <span className="text-muted-foreground">อัตราการชนะ</span>
                      <span className="font-bold text-emerald-400 text-lg">{(trends.win_rate * 100).toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <span className="text-muted-foreground">อัตราถูกแบน</span>
                      <span className="font-bold text-red-400 text-lg">{(trends.ban_rate * 100).toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between items-center pb-1">
                      <span className="text-muted-foreground">อัตราการเลือกเล่น</span>
                      <span className="font-bold text-blue-400 text-lg">{(trends.app_rate * 100).toFixed(2)}%</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Relations */}
            {hero.relation && (
              <Card className="bg-card/60 backdrop-blur-xl border-white/10 shadow-2xl overflow-hidden">
                <CardHeader className="bg-white/5 border-b border-white/5 pb-4">
                  <CardTitle className="text-2xl font-bold text-amber-400">ความเข้ากันได้</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  {hero.relation.assist && (
                    <div>
                      <h4 className="text-sm font-bold text-emerald-400 mb-2">คู่หูยอดเยี่ยม (Best With)</h4>
                      <div className="flex gap-2">
                        {hero.relation.assist.target_hero?.map((h: any, i: number) => (
                          <img key={i} src={h.data?.head} alt="hero" className="w-10 h-10 rounded-full border border-emerald-500/50" />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{hero.relation.assist.desc}</p>
                    </div>
                  )}
                  {hero.relation.strong && (
                    <div>
                      <h4 className="text-sm font-bold text-blue-400 mb-2">ได้เปรียบ (Strong Against)</h4>
                      <div className="flex gap-2">
                        {hero.relation.strong.target_hero?.map((h: any, i: number) => (
                          <img key={i} src={h.data?.head} alt="hero" className="w-10 h-10 rounded-full border border-blue-500/50" />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{hero.relation.strong.desc}</p>
                    </div>
                  )}
                  {hero.relation.weak && (
                    <div>
                      <h4 className="text-sm font-bold text-red-400 mb-2">เสียเปรียบ (Weak Against)</h4>
                      <div className="flex gap-2">
                        {hero.relation.weak.target_hero?.map((h: any, i: number) => (
                          <img key={i} src={h.data?.head} alt="hero" className="w-10 h-10 rounded-full border border-red-500/50" />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{hero.relation.weak.desc}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Skills & Skins */}
          <div className="lg:col-span-8 space-y-12">
            <div>
              <h2 className="text-4xl font-black border-b border-white/10 pb-6 mb-8 inline-block bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
                ทักษะ (Skills)
              </h2>
              <div className="grid gap-6">
                {skills.map((skill: any, index: number) => (
                  <Card key={index} className="bg-card/40 backdrop-blur-md border-white/5 hover:border-amber-500/30 transition-all duration-300 hover:shadow-[0_0_30px_-10px_rgba(234,179,8,0.2)]">
                    <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">
                      {skill.skillicon && (
                        <div className="shrink-0">
                          <img 
                            src={skill.skillicon} 
                            alt={skill.skillname} 
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl shadow-xl ring-4 ring-white/5" 
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          <h3 className="text-2xl font-bold text-amber-300">{skill.skillname}</h3>
                          {skill.skilltag?.map((tag: any, i: number) => (
                            <Badge key={i} variant="outline" className="text-sm border-white/20 bg-white/5">
                              {tag.tagname}
                            </Badge>
                          ))}
                        </div>
                        <div className="text-sm text-muted-foreground/80 mb-4 font-mono bg-black/40 px-3 py-1.5 rounded-md w-fit border border-white/5">
                          {skill["skillcd&cost"]}
                        </div>
                        <div 
                          className="text-base text-foreground/90 leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: skill.skilldesc || "" }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {skills.length === 0 && (
                  <p className="text-muted-foreground text-lg">ไม่พบข้อมูลสกิล</p>
                )}
              </div>
            </div>

            {combos && combos.desc && (
              <div>
                <h2 className="text-4xl font-black border-b border-white/10 pb-6 mb-8 mt-16 inline-block bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
                  คอมโบสกิล ({combos.title})
                </h2>
                <Card className="bg-card/40 backdrop-blur-md border-amber-500/20 shadow-[0_0_30px_-10px_rgba(234,179,8,0.1)]">
                  <CardContent className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-2 mb-6">
                      {combos.skill_id?.map((s: any, i: number) => (
                        <div key={i} className="flex items-center">
                          <img src={s.data?.skillicon} className="w-12 h-12 rounded-lg ring-2 ring-amber-500/50" alt="combo step" />
                          {i < combos.skill_id.length - 1 && <span className="mx-2 text-amber-500/50 font-bold">{">"}</span>}
                        </div>
                      ))}
                    </div>
                    <p className="text-base text-foreground/90 leading-relaxed">
                      {combos.desc}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            <div>
              <h2 className="text-4xl font-black border-b border-white/10 pb-6 mb-8 mt-16 inline-block bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
                สกิน (Skins)
              </h2>
              {skins.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                  {skins.map((skin: any, index: number) => (
                    <div key={index} className="group relative rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black/50 aspect-[3/4]">
                      <img 
                        src={skin.painting || skin.head} 
                        alt={skin.name} 
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" 
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100" />
                      <div className="absolute bottom-0 left-0 right-0 p-5 transform transition-transform duration-300">
                        <p className="font-bold text-white drop-shadow-lg text-lg line-clamp-2 leading-tight">{skin.name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground bg-card/20 p-10 rounded-2xl text-center border border-white/5 text-lg">
                  ฮีโร่ตัวนี้ยังไม่มีข้อมูลสกินในระบบ
                </p>
              )}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
