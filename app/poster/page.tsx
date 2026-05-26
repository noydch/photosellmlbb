"use client";

import { useState, useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from "react";
import { fetchAllHeroes, fetchHeroDetails } from "./actions";
import { Rnd } from "react-rnd";
import JSZip from "jszip";
import { toPng, toJpeg } from "html-to-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trash2, Download, Plus, Image as ImageIcon, X, Check, ChevronsUpDown, Save, FolderOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ReactCrop, { Crop, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";
import { saveProjectToDB, loadProjectFromDB, getAllProjectsFromDB } from "@/lib/db";

export default function PosterBuilderPage() {
  const [heroes, setHeroes] = useState<any[]>([]);
  const [tabs, setTabs] = useState<{id: string, name: string}[]>([{ id: 'tab-1', name: 'ภาพที่ 1' }]);
  const [activeTab, setActiveTab] = useState<string>('tab-1');
  const { t } = useLanguage();

  const [hasStarted, setHasStarted] = useState(false);
  const [savedProjects, setSavedProjects] = useState<string[]>([]);
  const [projectName, setProjectName] = useState<string>("");
  const [startType, setStartType] = useState<"new" | "continue">("continue");
  
  const editorRefs = useRef<Record<string, any>>({});
  const [isGlobalSaving, setIsGlobalSaving] = useState(false);
  const [isGlobalDownloading, setIsGlobalDownloading] = useState(false);
  const [projectDataMap, setProjectDataMap] = useState<Record<string, any>>({});

  useEffect(() => {
    fetchAllHeroes().then(setHeroes);
    getAllProjectsFromDB().then(projects => {
      setSavedProjects(projects);
      if (projects.length > 0) {
        setProjectName(projects[0]); // default to first project
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (hasStarted && startType === "continue" && projectName) {
      loadProjectFromDB(projectName).then(data => {
        if (data && data.version === 2 && data.tabs) {
           setTabs(data.tabs.map((t: any) => ({ id: t.id, name: t.name })));
           setProjectDataMap(data.tabsData || {});
        } else if (data && data.version === 1) {
           // migrate old data
           setProjectDataMap({ 'tab-1': data });
        }
      });
    }
  }, [hasStarted, startType, projectName]);

  const saveAllTabs = async () => {
    setIsGlobalSaving(true);
    try {
      const tabsData: Record<string, any> = {};
      for (const tab of tabs) {
        if (editorRefs.current[tab.id]) {
          tabsData[tab.id] = editorRefs.current[tab.id].getPosterData();
        }
      }
      const projectData = {
        version: 2,
        tabs: tabs,
        tabsData: tabsData
      };
      await saveProjectToDB(projectName, projectData);
      alert(t('saveSuccess'));
    } catch (err) {
      console.error(err);
      alert(t('saveError'));
    } finally {
      setIsGlobalSaving(false);
    }
  };

  const downloadAllTabsAsZip = async () => {
    setIsGlobalDownloading(true);
    try {
      const zip = new JSZip();
      let hasData = false;
      const originalActiveTab = activeTab;

      for (let i = 0; i < tabs.length; i++) {
        const tab = tabs[i];
        if (editorRefs.current[tab.id]) {
          setActiveTab(tab.id);
          await new Promise(r => setTimeout(r, 300)); // wait for tab to render and images to load
          const res = await editorRefs.current[tab.id].getDownloadDataUrl("png");
          if (res) {
            const base64Data = res.dataUrl.split(',')[1];
            // Use index or tab.id to prevent Thai filenames from being stripped and overwriting each other in zip
            zip.file(`${res.name}-tab-${i + 1}.png`, base64Data, {base64: true});
            hasData = true;
          }
        }
      }
      
      setActiveTab(originalActiveTab);

      if (hasData) {
        const content = await zip.generateAsync({type: "blob"});
        const link = document.createElement("a");
        const safeProjectName = projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        link.download = `${safeProjectName}-all.zip`;
        link.href = URL.createObjectURL(content);
        link.click();
      }
    } catch (err) {
      console.error(err);
      alert(t('downloadError'));
    } finally {
      setIsGlobalDownloading(false);
    }
  };

  const addTab = () => {
    const newId = `tab-${Date.now()}`;
    setTabs([...tabs, { id: newId, name: `${t('imageNum')} ${tabs.length + 1}` }]);
    setActiveTab(newId);
  };

  const closeTab = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (tabs.length === 1) return; // Prevent closing last tab
    const newTabs = tabs.filter(t => t.id !== id);
    setTabs(newTabs);
    if (activeTab === id) {
      setActiveTab(newTabs[newTabs.length - 1].id);
    }
  };

  const saveAllTabsRef = useRef(saveAllTabs);
  useEffect(() => {
    saveAllTabsRef.current = saveAllTabs;
  }, [saveAllTabs]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveAllTabsRef.current();
        return;
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  if (!hasStarted) {
    return (
      <div className="container mx-auto px-4 py-8 flex flex-col items-center justify-center min-h-[70vh]">
        <div className="max-w-md w-full bg-neutral-900 border border-white/10 rounded-xl p-8 shadow-2xl flex flex-col items-center gap-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-amber-500 mb-2">{t('posterBuilderTitle')}</h1>
            <p className="text-muted-foreground">{t('posterBuilderDesc')}</p>
          </div>
          
          <div className="flex flex-col gap-4 w-full mt-4">
            <div className="space-y-2">
              <Label>{t('newProjectName')}</Label>
              <Input 
                placeholder={t('projectNamePlaceholder')} 
                value={startType === "new" ? projectName : ""} 
                onChange={(e) => { setStartType("new"); setProjectName(e.target.value); }}
              />
              <Button 
                onClick={() => { 
                  if (!projectName && startType === "new") { alert(t('alertPleaseName')); return; }
                  setHasStarted(true); 
                }} 
                className="w-full h-12 bg-amber-500 hover:bg-amber-600 text-black font-bold text-lg mt-2"
              >
                <Plus className="w-5 h-5 mr-2" /> {t('createNewProject')}
              </Button>
            </div>

            {savedProjects.length > 0 && (
              <>
                <div className="relative flex items-center py-2">
                  <div className="flex-grow border-t border-white/10"></div>
                  <span className="flex-shrink-0 mx-4 text-white/50 text-xs">{t('orSelectOldProject')}</span>
                  <div className="flex-grow border-t border-white/10"></div>
                </div>

                <div className="space-y-2">
                  <Select 
                    value={startType === "continue" ? projectName : ""} 
                    onValueChange={(v) => { setStartType("continue"); setProjectName(v || ""); }}
                  >
                    <SelectTrigger className="w-full h-10 border-white/20 bg-black">
                      <SelectValue placeholder={t('selectProjectPlaceholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      {savedProjects.map(proj => (
                        <SelectItem key={proj} value={proj}>{proj}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    onClick={() => { 
                      if (!projectName && startType === "continue") { alert(t('alertPleaseSelect')); return; }
                      setStartType("continue"); 
                      setHasStarted(true); 
                    }} 
                    variant="outline" 
                    className="w-full h-12 border-amber-500 text-amber-500 hover:bg-amber-500/10 font-bold text-lg mt-2"
                  >
                    <FolderOpen className="w-5 h-5 mr-2" /> {t('continueProject')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Tabs Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide w-full sm:w-auto">
          {tabs.map(tab => (
            <div 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-t-lg cursor-pointer transition-colors border-b-2 ${
                activeTab === tab.id 
                  ? 'bg-card border-amber-500 text-amber-500' 
                  : 'bg-card/50 border-transparent hover:bg-card/80'
              }`}
            >
              <span className="text-sm font-medium whitespace-nowrap">{tab.name}</span>
              {tabs.length > 1 && (
                <X 
                  className="w-3 h-3 hover:text-red-500 transition-colors" 
                  onClick={(e) => closeTab(e, tab.id)}
                />
              )}
            </div>
          ))}
          <Button onClick={addTab} variant="outline" size="sm" className="ml-2 h-8 border-dashed border-white/20 hover:border-amber-500 hover:text-amber-500">
            <Plus className="w-4 h-4 mr-1" /> {t("posterBuilder")}
          </Button>
        </div>
        <div className="flex gap-2 w-full sm:w-auto justify-end shrink-0">
          <Button onClick={saveAllTabs} disabled={isGlobalSaving} variant="outline" className="border-amber-500 text-amber-500 hover:bg-amber-500/10">
            <Save className="w-4 h-4 mr-2" /> {t("saveProjectBtn")}
          </Button>
          <Button onClick={downloadAllTabsAsZip} disabled={isGlobalDownloading} className="bg-amber-500 text-black hover:bg-amber-600">
            <Download className="w-4 h-4 mr-2" /> {t("downloadAllBtn")}
          </Button>
        </div>
      </div>

      {/* Editors */}
      {tabs.map(tab => (
        <PosterEditor 
          key={tab.id} 
          ref={(el) => { if (el) editorRefs.current[tab.id] = el; }}
          tabId={tab.id} 
          isActive={activeTab === tab.id} 
          heroes={heroes} 
          projectName={projectName}
          initialData={projectDataMap[tab.id]}
        />
      ))}
    </div>
  );
}

const PosterEditor = forwardRef(({ isActive, heroes, tabId, projectName, initialData }: { isActive: boolean, heroes: any[], tabId: string, projectName: string, initialData?: any }, ref) => {
  const [selectedHeroId, setSelectedHeroId] = useState<string>("");
  const [heroDetails, setHeroDetails] = useState<any>(null);
  const [heroDropdownOpen, setHeroDropdownOpen] = useState(false);
  const { t } = useLanguage();
  
  const [selectedElement, setSelectedElement] = useState<{ id: string, type: 'text' | 'image' } | null>(null);

  const [bgImage, setBgImage] = useState<string>("");
  const [bgColor, setBgColor] = useState<string>("#171717");
  const [bgType, setBgType] = useState<"image" | "color">("image");
  const [bgScale, setBgScale] = useState<number>(100);
  const [extraImages, setExtraImages] = useState<{id: string, url: string, x?: number, y?: number, width?: string|number, height?: string|number}[]>([]);
  const [selectedGridSkins, setSelectedGridSkins] = useState<any[]>([]);
  
  const [texts, setTexts] = useState<any[]>([]);
  
  const posterRef = useRef<HTMLDivElement>(null);

  // Cropping State
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<{id: string, url: string} | null>(null);
  const [crop, setCrop] = useState<Crop>({ unit: '%', width: 50, height: 50, x: 25, y: 25 });
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Export Quality
  const [exportQuality, setExportQuality] = useState<number>(2);

  useImperativeHandle(ref, () => ({
    getPosterData: () => ({
      selectedHeroId,
      bgImage,
      bgColor,
      bgType,
      bgScale,
      extraImages,
      selectedGridSkins,
      texts
    }),
    getDownloadDataUrl: async (format: "png" | "jpg") => {
      if (!posterRef.current) return null;
      try {
        const dataUrl = format === "png" 
          ? await toPng(posterRef.current, { pixelRatio: exportQuality, cacheBust: true, useCORS: true } as any)
          : await toJpeg(posterRef.current, { quality: 1.0, pixelRatio: exportQuality, cacheBust: true, useCORS: true } as any);
        const safeProjectName = projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        return { dataUrl, name: `poster-${safeProjectName}` };
      } catch (err) {
        console.error(err);
        return null;
      }
    }
  }));

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  useEffect(() => {
    if (initialData) {
      if (initialData.selectedHeroId !== undefined) setSelectedHeroId(initialData.selectedHeroId);
      if (initialData.bgImage !== undefined) setBgImage(initialData.bgImage);
      if (initialData.bgColor !== undefined) setBgColor(initialData.bgColor);
      if (initialData.bgType !== undefined) setBgType(initialData.bgType);
      if (initialData.bgScale !== undefined) setBgScale(initialData.bgScale);
      if (initialData.extraImages !== undefined) setExtraImages(initialData.extraImages);
      if (initialData.selectedGridSkins !== undefined) setSelectedGridSkins(initialData.selectedGridSkins);
      if (initialData.texts !== undefined) setTexts(initialData.texts);
    }
  }, [initialData]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        if (!selectedElement) return;
        let dataToCopy = null;
        if (selectedElement.type === 'text') {
          const textItem = texts.find(t => t.id === selectedElement.id);
          if (textItem) dataToCopy = { type: 'text', data: textItem };
        } else if (selectedElement.type === 'image') {
          const imgItem = extraImages.find(img => img.id === selectedElement.id);
          if (imgItem) dataToCopy = { type: 'image', data: imgItem };
        }
        
        if (dataToCopy) {
          localStorage.setItem('mlbb-poster-clipboard', JSON.stringify(dataToCopy));
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        const isShift = e.shiftKey;
        const clipDataStr = localStorage.getItem('mlbb-poster-clipboard');
        if (!clipDataStr) return;
        
        try {
          const clipData = JSON.parse(clipDataStr);
          const newId = Date.now().toString() + Math.random().toString();
          
          if (clipData.type === 'text') {
            const newText = { ...clipData.data, id: newId };
            if (!isShift) {
              newText.x = (newText.x || 50) + 20;
              newText.y = (newText.y || 50) + 20;
            }
            setTexts(prev => [...prev, newText]);
            setSelectedElement({ id: newId, type: 'text' });
          } else if (clipData.type === 'image') {
            const newImage = { ...clipData.data, id: newId };
            if (!isShift) {
              newImage.x = (newImage.x || 50) + 20;
              newImage.y = (newImage.y || 50) + 20;
            }
            setExtraImages(prev => [...prev, newImage]);
            setSelectedElement({ id: newId, type: 'image' });
          }
        } catch(err) {}
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedHeroId, bgImage, bgColor, bgType, bgScale, extraImages, selectedGridSkins, texts, selectedElement
  ]);

  const getCroppedImg = useCallback((image: HTMLImageElement, crop: PixelCrop): string => {
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    canvas.width = crop.width;
    canvas.height = crop.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    
    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      crop.width,
      crop.height
    );
    return canvas.toDataURL('image/png');
  }, []);

  const fetchAsBase64 = async (url: string) => {
    try {
      const proxyUrl = getProxyUrl(url);
      if (proxyUrl.startsWith("data:") || proxyUrl.startsWith("blob:")) return proxyUrl;
      const res = await fetch(proxyUrl);
      const blob = await res.blob();
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      console.error("fetchAsBase64 error", e);
      return url; // fallback
    }
  };

  useEffect(() => {
    // This is handled in parent now
  }, []);

  useEffect(() => {
    if (selectedHeroId) {
      fetchHeroDetails(parseInt(selectedHeroId)).then(async (res) => {
        setHeroDetails(res);
        if (res) {
          // Fetch skins from Fandom Wiki API
          try {
            const wikiRes = await fetch(`/api/wiki-skins?heroName=${encodeURIComponent(res.name)}`);
            const wikiData = await wikiRes.json();
            if (wikiData.skins && wikiData.skins.length > 0) {
              const mappedSkins = wikiData.skins.map((s: any) => ({
                name: s.name,
                head: s.url,
                painting: s.url
              }));
              
              setHeroDetails((prev: any) => ({
                ...prev,
                skins: [...prev.skins, ...mappedSkins]
              }));
            }
          } catch (err) {
            console.error("Failed to fetch wiki skins", err);
          }
        }
      });
    }
  }, [selectedHeroId]);

  const handleHeroChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedHeroId(e.target.value);
  };

  const handleCustomBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setBgImage(base64);
      } catch (err) {
        console.error("Failed to convert image", err);
      }
    }
  };

  const toggleGridSkin = async (skin: any) => {
    if (selectedGridSkins.find((s) => s.name === skin.name)) {
      setSelectedGridSkins(selectedGridSkins.filter((s) => s.name !== skin.name));
    } else {
      const base64 = await fetchAsBase64(skin.painting || skin.head);
      setSelectedGridSkins([...selectedGridSkins, { ...skin, painting: base64, head: base64 }]);
    }
  };

  const addText = () => {
    setTexts([
      ...texts,
      {
        id: Date.now().toString(),
        text: t('defaultText'),
        color: "#ffffff",
        fontSize: 32,
        x: 50,
        y: 50,
        strokeColor: "#000000",
        strokeWidth: 0,
        strokeType: "outside",
        isGradient: false,
        gradientColor2: "#aaaaaa"
      },
    ]);
  };

  const updateText = (id: string, field: string, value: any) => {
    setTexts(texts.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const removeText = (id: string) => {
    setTexts(texts.filter((t) => t.id !== id));
  };

  // Process image URL through proxy to avoid CORS
  const getProxyUrl = (url: string) => {
    if (!url || url.startsWith("blob:") || url.startsWith("data:")) return url;
    return `/api/proxy?url=${encodeURIComponent(url)}`;
  };

  const downloadImage = async (format: "png" | "jpg") => {
    if (!posterRef.current) return;
    try {
      const dataUrl = format === "png" 
        ? await toPng(posterRef.current, { pixelRatio: exportQuality, cacheBust: true, useCORS: true } as any)
        : await toJpeg(posterRef.current, { quality: 1.0, pixelRatio: exportQuality, cacheBust: true, useCORS: true } as any);
        
      const link = document.createElement("a");
      const safeProjectName = projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.download = `poster-${safeProjectName}.${format}`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Error generating image:", err);
      alert(t('downloadError'));
    }
  };

  return (
    <>
      <div className={`flex flex-col lg:flex-row gap-8 ${isActive ? 'flex' : 'hidden'}`}>
        
        {/* Left: Canvas Area */}
        <div className="w-full lg:w-7/12">
          <div className="sticky top-8 flex flex-col items-center">
            <div className="mb-4 w-full flex justify-between items-center">
              <h2 className="text-2xl font-bold">{t("preview")}</h2>
            <div className="flex gap-2 items-center">
              <Select value={exportQuality.toString()} onValueChange={(v) => setExportQuality(parseInt(v || "2"))}>
                <SelectTrigger className="w-[120px] h-10 border-white/20 bg-black text-xs">
                  <SelectValue placeholder={t("sharpness")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">{t("normal")}</SelectItem>
                  <SelectItem value="2">{t("sharp")}</SelectItem>
                  <SelectItem value="3">{t("ultra")}</SelectItem>
                </SelectContent>
              </Select>
              
              {/* Removed per-tab save buttons to use global save */}

              <Button onClick={() => downloadImage("png")} variant="default" className="bg-amber-500 hover:bg-amber-600 text-black">
                <Download className="w-4 h-4 mr-2" /> PNG
              </Button>
              <Button onClick={() => downloadImage("jpg")} variant="outline" className="border-amber-500 text-amber-500 hover:bg-amber-500/10">
                <Download className="w-4 h-4 mr-2" /> JPG
              </Button>
            </div>
          </div>

          <div className="w-full max-w-[600px] bg-black border border-white/20 rounded-lg overflow-hidden flex items-center justify-center relative shadow-2xl">
            {/* The actual poster container */}
            <div 
              ref={posterRef}
              className="relative w-full aspect-[4/5] bg-neutral-900 overflow-hidden"
              onClick={(e) => {
                if (e.target === posterRef.current) setSelectedElement(null);
              }}
              style={{
                backgroundColor: bgColor,
                backgroundImage: bgType === "image" && bgImage ? `url(${getProxyUrl(bgImage)})` : "none",
                backgroundSize: bgScale === 100 ? "cover" : `${bgScale}%`,
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
              }}
            >
              {/* Overlay gradient for text readability */}
              <div className="absolute inset-0 bg-black/40 pointer-events-none" />

              {/* Extra Images */}
              {extraImages.map((img, index) => (
                <Rnd
                  key={img.id}
                  bounds="parent"
                  default={{ x: img.x !== undefined ? img.x : 50 + (index * 20), y: img.y !== undefined ? img.y : 50 + (index * 20), width: img.width || 300, height: img.height || 'auto' }}
                  onDragStop={(e, d) => setExtraImages(prev => prev.map(p => p.id === img.id ? { ...p, x: d.x, y: d.y } : p))}
                  onResizeStop={(e, direction, ref, delta, position) => setExtraImages(prev => prev.map(p => p.id === img.id ? { ...p, width: ref.style.width, height: ref.style.height, ...position } : p))}
                  enableResizing={{ top:true, right:true, bottom:true, left:true, topRight:true, bottomRight:true, bottomLeft:true, topLeft:true }}
                  className="z-10 group"
                  onMouseDown={() => setSelectedElement({ id: img.id, type: 'image' })}
                  onTouchStart={() => setSelectedElement({ id: img.id, type: 'image' })}
                >
                  <img 
                    src={getProxyUrl(img.url)} 
                    alt="Extra" 
                    className="w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] pointer-events-none"
                    crossOrigin="anonymous"
                  />
                  <div className={`absolute inset-0 border-2 pointer-events-none transition-colors ${selectedElement?.id === img.id && selectedElement?.type === 'image' ? 'border-amber-500 border-solid shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'border-dashed border-transparent group-hover:border-amber-500/50'}`} />
                  <button 
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setExtraImages(extraImages.filter(e => e.id !== img.id));
                    }}
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      setExtraImages(extraImages.filter(e => e.id !== img.id));
                    }}
                    className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-20 shadow-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </Rnd>
              ))}

              {/* Text Elements */}
              {texts.map((textItem) => {
                const baseStyle: any = {
                  fontSize: `${textItem.fontSize}px`,
                };
                
                if (textItem.isGradient) {
                  baseStyle.backgroundImage = `linear-gradient(to bottom, ${textItem.color}, ${textItem.gradientColor2})`;
                  baseStyle.WebkitBackgroundClip = "text";
                  baseStyle.WebkitTextFillColor = "transparent";
                } else {
                  baseStyle.color = textItem.color;
                }

                const strokeType = textItem.strokeType || "outside";
                const strokeStyle = textItem.strokeWidth > 0 ? `${textItem.strokeWidth}px ${textItem.strokeColor}` : "none";

                return (
                  <Rnd
                    key={textItem.id}
                    className="z-50 group"
                    bounds="parent"
                    default={{ x: textItem.x, y: textItem.y, width: 'auto', height: 'auto' }}
                    onDragStop={(e, d) => { updateText(textItem.id, 'x', d.x); updateText(textItem.id, 'y', d.y); }}
                    onMouseDown={() => setSelectedElement({ id: textItem.id, type: 'text' })}
                    onTouchStart={() => setSelectedElement({ id: textItem.id, type: 'text' })}
                  >
                    <div className="relative font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] whitespace-pre-wrap leading-tight">
                      <div className={`absolute -inset-2 border-2 pointer-events-none transition-colors ${selectedElement?.id === textItem.id && selectedElement?.type === 'text' ? 'border-amber-500 border-solid shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'border-dashed border-transparent group-hover:border-amber-500/50'}`} />
                      {strokeType === 'outside' && textItem.strokeWidth > 0 ? (
                        <>
                          <div 
                            className="absolute top-0 left-0 w-full h-full pointer-events-none"
                            style={{
                              ...baseStyle,
                              WebkitTextStroke: `${textItem.strokeWidth * 2}px ${textItem.strokeColor}`,
                              zIndex: -1
                            }}
                          >
                            {textItem.text}
                          </div>
                          <div style={baseStyle}>
                            {textItem.text}
                          </div>
                        </>
                      ) : (
                        <div style={{ ...baseStyle, WebkitTextStroke: strokeStyle }}>
                          {textItem.text}
                        </div>
                      )}
                    </div>
                  </Rnd>
                );
              })}

              {/* Bottom Grid for selected skins */}
              {selectedGridSkins.length > 0 && (
                <div className="absolute bottom-0 left-0 w-full p-4 bg-gradient-to-t from-black via-black/80 to-transparent">
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                    {selectedGridSkins.map((skin, i) => (
                      <div key={i} className="relative aspect-[3/4] rounded-md overflow-hidden border border-white/20 shadow-lg">
                        <img 
                          src={getProxyUrl(skin.painting || skin.head)} 
                          alt={skin.name} 
                          className="w-full h-full object-cover"
                          crossOrigin="anonymous"
                        />
                        <div className="absolute bottom-0 w-full bg-black/60 p-1">
                          <p className="text-[8px] sm:text-[10px] text-center text-white truncate">{skin.name}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <p className="text-muted-foreground text-sm mt-4">
            {t("dragTextHint")}
          </p>
          </div>
        </div>

        {/* Right: Controls Area */}
        <div className="w-full lg:w-5/12 space-y-6">
          <Card className="bg-card/40 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle>{t("imageSettings")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-2 flex flex-col">
                <Label>{t("selectHero")}</Label>
                <Popover open={heroDropdownOpen} onOpenChange={setHeroDropdownOpen}>
                  <PopoverTrigger 
                    className={cn(buttonVariants({ variant: "outline" }), "w-full justify-between h-14 bg-background border-input px-3")}
                    aria-expanded={heroDropdownOpen}
                  >
                      {selectedHeroId && heroes.length > 0 ? (
                        <div className="flex items-center gap-3">
                          <img src={heroes.find((h) => h.id.toString() === selectedHeroId)?.image} className="w-8 h-8 rounded-full object-cover border border-white/20 bg-neutral-800" alt="Hero" />
                          <span className="text-sm font-medium">{heroes.find((h) => h.id.toString() === selectedHeroId)?.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground font-normal">{t("selectHeroPlaceholder")}</span>
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] sm:w-[400px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder={t("searchHero")} />
                      <CommandList>
                        <CommandEmpty>{t("heroNotFound")}</CommandEmpty>
                        <CommandGroup>
                          {heroes.map((h) => (
                            <CommandItem
                              key={h.id}
                              value={h.name}
                              onSelect={() => {
                                setSelectedHeroId(h.id.toString());
                                setHeroDropdownOpen(false);
                              }}
                              className="flex items-center gap-3 py-2 cursor-pointer"
                            >
                              <img src={h.image} className="w-8 h-8 rounded-full object-cover border border-white/20 bg-neutral-800" alt={h.name} />
                              <span className="text-sm font-medium">{h.name}</span>
                              <Check
                                className={cn(
                                  "ml-auto h-4 w-4",
                                  selectedHeroId === h.id.toString() ? "opacity-100 text-amber-500" : "opacity-0"
                                )}
                              />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-4">
                <Label className="text-base font-semibold">{t("bgSettings")}</Label>
                <div className="flex gap-4 mb-2">
                  <label className="flex items-center gap-2 cursor-pointer text-sm">
                    <input type="radio" name="bgType" value="image" checked={bgType === "image"} onChange={() => setBgType("image")} className="accent-amber-500" />
                    {t("bgImage")}
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm">
                    <input type="radio" name="bgType" value="color" checked={bgType === "color"} onChange={() => setBgType("color")} className="accent-amber-500" />
                    {t("bgColor")}
                  </label>
                </div>
                
                {bgType === "color" && (
                  <div className="flex items-center gap-4 bg-background/50 p-3 rounded-lg border border-border/50">
                    <Label>{t("color")}</Label>
                    <Input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-16 h-10 p-1 cursor-pointer bg-transparent border-0" />
                  </div>
                )}

                {bgType === "image" && (
                  <div className="space-y-4 bg-background/50 p-3 rounded-lg border border-border/50">
                    <div className="flex justify-between items-center mb-2">
                      <Label className="text-xs text-muted-foreground block">{t("uploadBg")}</Label>
                      {bgImage && (
                        <button onClick={() => setBgImage("")} className="text-xs text-red-400 hover:text-red-300 transition">
                          {t("delete")}
                        </button>
                      )}
                    </div>
                    <Label className="relative flex flex-col items-center justify-center w-24 h-24 border-2 border-dashed border-white/20 rounded-lg cursor-pointer hover:border-amber-500 hover:bg-amber-500/10 transition-all group overflow-hidden mb-2">
                      {bgImage ? (
                        <img src={getProxyUrl(bgImage)} className="w-full h-full object-cover opacity-80 group-hover:opacity-40 transition-opacity" alt="bg preview" />
                      ) : (
                        <div className="flex flex-col items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-muted-foreground group-hover:text-amber-500 mb-1" />
                          <span className="text-[10px] text-muted-foreground group-hover:text-amber-500 font-medium">อัปโหลด</span>
                        </div>
                      )}
                      {bgImage && (
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-xs font-medium text-white drop-shadow-md">เปลี่ยนรูป</span>
                        </div>
                      )}
                      <Input type="file" accept="image/*" onChange={handleCustomBgUpload} className="hidden" />
                    </Label>
                    
                    <div className="space-y-1 pb-2">
                      <div className="flex justify-between items-center">
                        <Label className="text-xs text-muted-foreground">{t("bgScale")} ({bgScale}%)</Label>
                        {bgScale !== 100 && (
                          <button onClick={() => setBgScale(100)} className="text-[10px] text-amber-500 hover:underline">รีเซ็ต</button>
                        )}
                      </div>
                      <input 
                        type="range" 
                        min="50" 
                        max="300" 
                        value={bgScale} 
                        onChange={(e) => setBgScale(parseInt(e.target.value))} 
                        className="w-full accent-amber-500" 
                      />
                    </div>

                    {heroDetails && heroDetails.skins && heroDetails.skins.length > 0 && (
                      <div className="pt-2 border-t border-border/50">
                        <Label className="text-xs text-muted-foreground mb-2 block">หรือเลือกใช้สกินเป็นพื้นหลัง</Label>
                        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                          {heroDetails.skins.map((skin: any, idx: number) => {
                            const imgUrl = skin.painting || skin.head;
                            return (
                              <div 
                                key={`bg-${skin.name}-${idx}`}
                                onClick={async () => {
                                  const base64 = await fetchAsBase64(imgUrl);
                                  setBgImage(base64);
                                }}
                                className={`shrink-0 w-12 h-12 rounded-md overflow-hidden cursor-pointer border-2 transition-all ${bgImage === imgUrl ? 'border-amber-500 scale-105' : 'border-transparent opacity-60 hover:opacity-100'}`}
                                title={skin.name}
                              >
                                <img src={getProxyUrl(skin.head)} alt={skin.name} className="w-full h-full object-cover" />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {heroDetails && (
                <div className="space-y-4 pt-4 border-t border-border">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label>{t("extraImages")}</Label>
                      <div className="flex gap-3 items-center">
                        {extraImages.length > 0 && (
                          <button onClick={() => setExtraImages([])} className="text-xs text-red-400 hover:text-red-300 transition">
                            {t("delete")}
                          </button>
                        )}
                        <Label className="cursor-pointer text-xs text-amber-500 hover:underline flex items-center m-0">
                          <Plus className="w-3 h-3 mr-1"/> อัปโหลด
                          <Input 
                            type="file" 
                            accept="image/*" 
                            multiple
                            className="hidden" 
                            onChange={async (e) => {
                              const files = Array.from(e.target.files || []);
                              for (const file of files) {
                                try {
                                  const base64 = await fileToBase64(file);
                                  setExtraImages(prev => [...prev, { id: Date.now().toString() + Math.random(), url: base64 }]);
                                } catch (err) {
                                  console.error("Failed to convert image", err);
                                }
                              }
                            }} 
                          />
                        </Label>
                      </div>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                      {heroDetails.skins.map((skin: any, idx: number) => (
                        <div 
                          key={`extra-${skin.name}-${idx}`}
                          onClick={async () => {
                            const base64 = await fetchAsBase64(skin.painting || skin.head);
                            setExtraImages([...extraImages, { id: Date.now().toString() + Math.random(), url: base64 }]);
                          }}
                          className={`shrink-0 w-16 h-16 rounded-md overflow-hidden cursor-pointer border-2 border-transparent opacity-60 hover:opacity-100 hover:scale-105 transition-all`}
                        >
                          <img src={getProxyUrl(skin.head)} alt={skin.name} className="w-full h-full object-cover" title="คลิกเพื่อเพิ่มลงในรูป" />
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">{t("clickToAdd")}</p>

                    {/* Layer Manager */}
                    {extraImages.length > 0 && (
                      <div className="mt-4 border border-white/10 rounded-md p-3 bg-card/30">
                        <Label className="mb-2 block text-xs">{t("layerManager")}</Label>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {[...extraImages].reverse().map((img) => {
                            const originalIndex = extraImages.findIndex(e => e.id === img.id);
                            return (
                            <div key={`layer-${img.id}`} className="flex items-center justify-between bg-background p-2 rounded border border-border/50">
                              <img src={img.url} alt="layer" className="w-8 h-8 object-cover rounded bg-neutral-800" />
                              <div className="flex gap-1">
                                <button 
                                  title={t("bringForward")}
                                  onClick={() => {
                                    if (originalIndex === extraImages.length - 1) return;
                                    const newArr = [...extraImages];
                                    const temp = newArr[originalIndex];
                                    newArr[originalIndex] = newArr[originalIndex + 1];
                                    newArr[originalIndex + 1] = temp;
                                    setExtraImages(newArr);
                                  }}
                                  className="p-1 hover:bg-neutral-700 rounded text-muted-foreground hover:text-white"
                                >
                                  🔼
                                </button>
                                <button 
                                  title={t("sendBackward")}
                                  onClick={() => {
                                    if (originalIndex === 0) return;
                                    const newArr = [...extraImages];
                                    const temp = newArr[originalIndex];
                                    newArr[originalIndex] = newArr[originalIndex - 1];
                                    newArr[originalIndex - 1] = temp;
                                    setExtraImages(newArr);
                                  }}
                                  className="p-1 hover:bg-neutral-700 rounded text-muted-foreground hover:text-white"
                                >
                                  🔽
                                </button>
                                <button 
                                  title="ตัดภาพ (Crop)"
                                  onClick={() => {
                                    setImageToCrop(img);
                                    setCrop({ unit: '%', width: 50, height: 50, x: 25, y: 25 });
                                    setCompletedCrop(null);
                                    setCropModalOpen(true);
                                  }}
                                  className="p-1 hover:bg-neutral-700 rounded text-blue-400 hover:text-blue-300"
                                >
                                  ✂️
                                </button>
                                <button 
                                  title="ลบ (Delete)"
                                  onClick={() => setExtraImages(extraImages.filter(e => e.id !== img.id))}
                                  className="p-1 hover:bg-neutral-700 rounded text-red-400 hover:text-red-300"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          )})}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label>{t("gridSkins")}</Label>
                      <Label className="cursor-pointer text-xs text-amber-500 hover:underline flex items-center">
                        <Plus className="w-3 h-3 mr-1"/> เพิ่มสกินเอง
                        <Input 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const base64 = await fileToBase64(file);
                                const newSkin = { name: "Custom", head: base64, painting: base64 };
                                setHeroDetails({...heroDetails, skins: [...heroDetails.skins, newSkin]});
                              } catch (err) {
                                console.error("Failed to convert image", err);
                              }
                            }
                          }}
                        />
                      </Label>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                      {heroDetails.skins.map((skin: any) => {
                        const isSelected = selectedGridSkins.find((s) => s.head === skin.head);
                        return (
                          <div 
                            key={skin.name}
                            onClick={() => toggleGridSkin(skin)}
                            className={`relative aspect-square rounded-md overflow-hidden cursor-pointer border-2 transition-all ${isSelected ? 'border-amber-500' : 'border-transparent opacity-50 hover:opacity-100'}`}
                          >
                            <img src={getProxyUrl(skin.head)} alt={skin.name} className="w-full h-full object-cover" />
                            {isSelected && (
                              <div className="absolute inset-0 bg-amber-500/20 flex items-center justify-center">
                                <Badge className="bg-amber-500 text-black text-[10px] px-1 py-0 shadow-lg">เลือก</Badge>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card/40 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t("textSettings")}</CardTitle>
              <Button onClick={addText} size="sm" variant="outline" className="border-amber-500 text-amber-500 hover:bg-amber-500/10">
                <Plus className="w-4 h-4 mr-1" /> {t("addText")}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {texts.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-4">ยังไม่มีข้อความ กดปุ่มด้านบนเพื่อเพิ่ม</p>
              ) : (
                texts.map((textItem) => (
                  <div key={textItem.id} className="p-4 bg-black/40 rounded-lg border border-white/10 space-y-3 relative group">
                    <button 
                      onClick={() => removeText(textItem.id)}
                      className="absolute top-2 right-2 text-muted-foreground hover:text-red-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("content")}</Label>
                      <Input 
                        value={textItem.text} 
                        onChange={(e) => updateText(textItem.id, 'text', e.target.value)} 
                        className="bg-background/50 h-8"
                      />
                    </div>
                    <div className="flex gap-4">
                      <div className="space-y-1 flex-1">
                        <Label className="text-xs">{t("fontSize")} (px)</Label>
                        <Input 
                          type="number" 
                          value={textItem.fontSize} 
                          onChange={(e) => updateText(textItem.id, 'fontSize', parseInt(e.target.value) || 24)} 
                          className="bg-background/50 h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">{t("color")}</Label>
                        <Input 
                          type="color" 
                          value={textItem.color} 
                          onChange={(e) => updateText(textItem.id, 'color', e.target.value)} 
                          className="w-16 h-8 p-1 bg-background/50 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border/50 space-y-3">
                      <label className="flex items-center gap-2 cursor-pointer text-xs">
                        <input type="checkbox" checked={textItem.isGradient || false} onChange={(e) => updateText(textItem.id, 'isGradient', e.target.checked)} className="accent-amber-500" />
                        {t("gradientColor")}
                      </label>
                      {textItem.isGradient && (
                        <div className="space-y-1">
                          <Label className="text-xs">สีปลายทาง</Label>
                          <Input type="color" value={textItem.gradientColor2 || "#aaaaaa"} onChange={(e) => updateText(textItem.id, 'gradientColor2', e.target.value)} className="w-16 h-8 p-1 bg-background/50 cursor-pointer" />
                        </div>
                      )}

                      <div className="flex gap-4">
                        <div className="space-y-1 flex-1">
                          <Label className="text-xs">{t("strokeSize")} (px)</Label>
                          <Input type="number" value={textItem.strokeWidth || 0} onChange={(e) => updateText(textItem.id, 'strokeWidth', parseInt(e.target.value) || 0)} className="bg-background/50 h-8" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">{t("stroke")}</Label>
                          <Input type="color" value={textItem.strokeColor || "#000000"} onChange={(e) => updateText(textItem.id, 'strokeColor', e.target.value)} className="w-16 h-8 p-1 bg-background/50 cursor-pointer" />
                        </div>
                      </div>
                      <div className="space-y-1 mt-2">
                        <Label className="text-xs">{t("strokeType")}</Label>
                        <select 
                          className="w-full bg-background/50 border border-input rounded-md px-2 py-1 text-xs h-8 text-foreground"
                          value={textItem.strokeType || "outside"}
                          onChange={(e) => updateText(textItem.id, 'strokeType', e.target.value)}
                        >
                          <option value="outside">{t("strokeOutside")}</option>
                          <option value="center">{t("strokeCenter")}</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

      </div>

      {/* Crop Dialog */}
      <Dialog open={cropModalOpen} onOpenChange={setCropModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("cropDialogTitle")}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4">
            {imageToCrop && (
              <ReactCrop
                crop={crop}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(c) => setCompletedCrop(c)}
              >
                <img 
                  ref={imgRef}
                  src={getProxyUrl(imageToCrop.url)} 
                  alt="Crop preview" 
                  crossOrigin="anonymous"
                  className="max-h-[50vh] w-auto object-contain bg-black/20 rounded border border-white/10"
                />
              </ReactCrop>
            )}
            <div className="flex gap-2 justify-end w-full mt-4">
              <Button variant="outline" onClick={() => setCropModalOpen(false)}>{t("cancel")}</Button>
              <Button 
                className="bg-amber-500 hover:bg-amber-600 text-black"
                onClick={() => {
                  if (completedCrop && imgRef.current && imageToCrop) {
                    const croppedUrl = getCroppedImg(imgRef.current, completedCrop);
                    if (croppedUrl) {
                      setExtraImages(prev => prev.map(img => img.id === imageToCrop.id ? { ...img, url: croppedUrl } : img));
                    }
                  }
                  setCropModalOpen(false);
              }}>
                {t("confirmCrop")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
});
