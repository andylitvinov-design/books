"use client";

import {HolisticHouseBrand} from "./holistic-house-brand";

import {ArrowLeft, BookOpen, Bookmark, Globe, Play, RotateCcw, Search, Settings, Sparkles} from "lucide-react";
import {useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import {academyVideoInitialAudioLanguage} from "@/lib/academy-navigation.mjs";
import Link from "next/link";
import {rankDiscoveryVideos, VIDEO_GOALS} from "@/lib/video-discovery/ranker.mjs";
import {VIDEO_LIFE_AREAS,VIDEO_CONTENT_TYPES,VIDEO_DIRECTIONS,VIDEO_TRADITIONS,lifeAreasForIntent} from "@/lib/video-discovery/taxonomy.mjs";
import {LibraryFeed, type LibraryFeedItem} from "@/components/library-feed";
import type {PublicLocale} from "@/lib/public-locales";
import {listMyTubeCategories,listMyTubeSubcategories,listMyTubeTopics,listMyTubeScenarios,getMyTubeTopic} from "@/lib/mandala/mytube-content-taxonomy.mjs";
import {listMyTubeScenarioMotifs,listMyTubeStyles,videoMatchesMyTubeVisualFilter} from "@/lib/mandala/mytube-creative-choices.mjs";
import {getMyTubeScenarioPhotos} from "@/lib/mandala/story-photo-library.mjs";
import {matchesMyTubeShelf,sortMyTubeCourseLessons,sortMyTubeMasterPresentations} from "@/lib/video-discovery/mytube-shelves.mjs";
import {MY_VIDEO_CATEGORIES,matchesMyVideoCategory} from "@/lib/video-discovery/myvideo-category-tags.mjs";
import {MyTubeCoursePlaylists} from "@/components/mytube-course-playlists";
import {MyTubeYoutubeContinuation} from "@/components/mytube-youtube-continuation";
import {listMyTubePracticeCollections,matchesMyTubePracticeCollection} from "@/lib/video-discovery/mytube-practice-collections.mjs";
import styles from "./video-discovery.module.css";

type Order="for-you"|"series"|"newest";
type MyTubeFormat="all"|"practices"|"courses"|"videos"|"masters";
const STORAGE_KEY="hh-public-video-favorites-v1";
const labels={
  ru:{
    title:"Видео для вашего развития",lead:"Выберите цель — мы подберём видео из проверенных публичных материалов, а не рекламной ленты.",
    goals:["Для меня","Спокойствие","Энергия","Отношения","Работа","Смысл","Практики"],
    areas:["Бизнес и деньги","Отношения","Энергия и здоровье","Развитие и смыслы"],
    areaTitle:"Сфера жизни",focusTitle:"Что хотите развить?",all:"Любой вариант",advanced:"Дополнительные фильтры",refine:"Фильтры",collapse:"Скрыть фильтры",mytubeCategoryTitle:"Выберите направление",mytubeSubcategoryTitle:"Уточните потребность",mytubeTopicTitle:"Выберите конкретную тему",mytubeScenarioTitle:"Подходящий сценарий (предварительно)",mytubeAllScenarios:"Все сценарии",mytubeAny:"Все направления",mytubeAllSubcategories:"Все подкатегории",mytubeAllTopics:"Все темы",mytubeCategoryShort:"Категория",mytubeTopicShort:"Тема",mytubeCourses:"Курсы",mytubePractices:"Практики",mytubeMasters:"Мастера",mytubeVideos:"Видео",courseTypeLabel:"Тип курса",courseTraditionLabel:"Традиция",courseSeriesLabel:"Выберите курс",courseSelectType:"Выберите тип курса, чтобы открыть уроки.",courseSelectTradition:"Выберите традицию, чтобы открыть курсы.",courseNone:"Нет опубликованных курсов по выбранному направлению.",practiceNone:"Пока нет доступных опубликованных медитаций.",practiceCollectionsTitle:"Подборки медитаций",practiceFilteredNone:"В этой теме пока нет подходящих практик. Выберите другую подборку или «Все»." ,masterNone:"Пока нет опубликованных видеопрезентаций мастеров.",courseTypes:{temple:"Храмовые традиции",reiki:"Рейки и энергия",psychology:"Психология",somatic:"Телесные практики",other:"Другие курсы"},courseTraditions:{greek:"Греческая традиция",egyptian:"Египетская традиция",maya:"Традиция майя",other:"Другие традиции"},
    searchLabel:"Поиск видео",searchPlaceholder:"Поиск по названию, теме или автору…",
    sourceTitle:"Автор / источник",sourceAll:"Все источники",
    periodTitle:"Дата публикации",periodOptions:["За год","2020-е","2010-е","2000-е"],
    durationTitle:"Длительность",durationOptions:["До 4 минут","До 15 минут","4–20 минут","20–60 минут","Больше часа"],resetFilters:"Сбросить фильтры",durationAll:"Все",formatTitle:"Формат видео",shortFormat:"Краткие",studyFormat:"Обучение",shortsHint:"Короткие введения и анонсы",studyHint:"Уроки, занятия и практики",
    contentTitle:"Тип видео",directionTitle:"Направление",traditionTitle:"Традиция",
    types:["Мягкая медитация","Практика-подкачка","Объяснение","Урок курса"],
    directions:["Магическое","Храмовое","Психологическое","Рейки / энергия","Телесное"],
    traditions:["Египетская","Греческая","Майя","Ацтекская","Северная","Славянская","Римская","Зороастрийская и восточная","Другая"],
    areaReset:"Все сферы",
    original:"Язык оригинала",allAudio:"Все языки",order:"Порядок",forYou:"Для меня",series:"По сериям",newest:"Новые",
    saved:"Сохранённое",save:"Сохранить",unsave:"Убрать",dismiss:"Не подходит",
    restore:"Вернуть скрытые",reset:"Очистить сохранённое",
    note:"Подбор учитывает выбранную тему и сохранённые видео. Результаты тестов не используются. Сохранённое хранится только в этом браузере.",
    result:"Подбор по теме",allResult:"Видеоподборка",empty:"Видео по выбранным фильтрам пока нет. Попробуйте другую цель.",
  },
  en:{
    title:"Videos for your growth",lead:"Choose a goal to discover reviewed public videos, not an advertising-driven feed.",
    goals:["For you","Calm","Energy","Relationships","Work","Meaning","Practices"],
    areas:["Business & Money","Relationships","Energy & Health","Personal Growth"],
    areaTitle:"Life area",focusTitle:"What would you like to develop?",all:"Any",advanced:"More filters",refine:"Filters",collapse:"Hide filters",mytubeCategoryTitle:"Choose a direction",mytubeSubcategoryTitle:"Choose a need",mytubeTopicTitle:"Choose a specific topic",mytubeScenarioTitle:"Suggested story approach (provisional)",mytubeAllScenarios:"All scenarios",mytubeAny:"All directions",mytubeAllSubcategories:"All subcategories",mytubeAllTopics:"All topics",mytubeCategoryShort:"Category",mytubeTopicShort:"Topic",mytubeCourses:"Courses",mytubePractices:"Practices",mytubeMasters:"Masters",mytubeVideos:"Videos",courseTypeLabel:"Course type",courseTraditionLabel:"Tradition",courseSeriesLabel:"Choose a course",courseSelectType:"Choose a course type to see the lessons.",courseSelectTradition:"Choose a tradition to open its courses.",courseNone:"No published courses in this selection.",practiceNone:"No published meditation practices available yet.",practiceCollectionsTitle:"Meditation collections",practiceFilteredNone:"No matching practices in this topic. Try another collection or All.",masterNone:"No published master introductions are available yet.",courseTypes:{temple:"Temple traditions",reiki:"Reiki & energy",psychology:"Psychology",somatic:"Body practices",other:"Other courses"},courseTraditions:{greek:"Greek tradition",egyptian:"Egyptian tradition",maya:"Maya tradition",other:"Other traditions"},
    searchLabel:"Search videos",searchPlaceholder:"Search by title, topic or creator…",
    sourceTitle:"Creator / source",sourceAll:"All sources",
    periodTitle:"Upload date",periodOptions:["Past year","2020s","2010s","2000s"],
    durationTitle:"Duration",durationOptions:["Under 4 minutes","Up to 15 minutes","4–20 minutes","20–60 minutes","Over 1 hour"],resetFilters:"Reset filters",durationAll:"All",formatTitle:"Video format",shortFormat:"Shorts",studyFormat:"Study",shortsHint:"Brief introductions and previews",studyHint:"Lessons, learning and guided practices",
    contentTitle:"Video type",directionTitle:"Approach",traditionTitle:"Tradition",
    types:["Soft meditation","Energy practice","Explanation","Course lesson"],
    directions:["Symbolic / magical","Temple practice","Psychological","Reiki / energy","Somatic"],
    traditions:["Egyptian","Greek","Maya","Aztec","Northern","Slavic","Roman","Zoroastrian & Eastern","Other"],
    areaReset:"All life areas",
    original:"Original audio",allAudio:"All languages",order:"Sort",forYou:"For you",series:"By series",newest:"Newest",
    saved:"Saved",save:"Save",unsave:"Unsave",dismiss:"Not for me",
    restore:"Restore hidden",reset:"Clear saved",
    note:"Recommendations use your topic and saved public videos, never test results. Saved IDs stay in this browser.",
    result:"Selected topic",allResult:"Video picks",empty:"No videos match these filters. Choose another goal.",
  },
  es:{
    title:"Vídeos para tu crecimiento",lead:"Elige un objetivo para descubrir vídeos públicos revisados, no una lista impulsada por anuncios.",
    goals:["Para mí","Calma","Energía","Relaciones","Trabajo","Sentido","Prácticas"],
    areas:["Negocios y dinero","Relaciones","Energía y salud","Crecimiento personal"],
    areaTitle:"Área de vida",focusTitle:"¿Qué quieres desarrollar?",all:"Cualquiera",advanced:"Más filtros",refine:"Filtros",collapse:"Ocultar filtros",mytubeCategoryTitle:"Elige un área",mytubeSubcategoryTitle:"Elige una necesidad",mytubeTopicTitle:"Elige un tema concreto",mytubeScenarioTitle:"Enfoque narrativo sugerido (provisional)",mytubeAllScenarios:"Todos los guiones",mytubeAny:"Todas las áreas",mytubeAllSubcategories:"Todas las subcategorías",mytubeAllTopics:"Todos los temas",mytubeCategoryShort:"Categoría",mytubeTopicShort:"Tema",mytubeCourses:"Cursos",mytubePractices:"Prácticas",mytubeMasters:"Maestros",mytubeVideos:"Vídeos",courseTypeLabel:"Tipo de curso",courseTraditionLabel:"Tradición",courseSeriesLabel:"Elige un curso",courseSelectType:"Elige un tipo de curso para ver las lecciones.",courseSelectTradition:"Elige una tradición para ver los cursos.",courseNone:"No hay cursos publicados para esta selección.",practiceNone:"Todavía no hay meditaciones publicadas disponibles.",practiceCollectionsTitle:"Colecciones de meditación",practiceFilteredNone:"No hay prácticas de esta temática. Elige otra colección o Todas.",masterNone:"Todavía no hay presentaciones publicadas de maestros.",courseTypes:{temple:"Tradiciones del templo",reiki:"Reiki y energía",psychology:"Psicología",somatic:"Prácticas corporales",other:"Otros cursos"},courseTraditions:{greek:"Tradición griega",egyptian:"Tradición egipcia",maya:"Tradición maya",other:"Otras tradiciones"},
    searchLabel:"Buscar vídeos",searchPlaceholder:"Buscar por título, tema o autor…",
    sourceTitle:"Autor / fuente",sourceAll:"Todas las fuentes",
    periodTitle:"Fecha de publicación",periodOptions:["Último año","Década de 2020","Década de 2010","Década de 2000"],
    durationTitle:"Duración",durationOptions:["Menos de 4 minutos","Hasta 15 minutos","4–20 minutos","20–60 minutos","Más de 1 hora"],resetFilters:"Restablecer filtros",durationAll:"Todos",formatTitle:"Formato de vídeo",shortFormat:"Breves",studyFormat:"Clases",shortsHint:"Introducciones y avances",studyHint:"Lecciones, formación y prácticas",
    contentTitle:"Tipo de vídeo",directionTitle:"Enfoque",traditionTitle:"Tradición",
    types:["Meditación suave","Práctica energética","Explicación","Lección de curso"],
    directions:["Simbólico / mágico","Práctica del templo","Psicológico","Reiki / energía","Somático"],
    traditions:["Egipcia","Griega","Maya","Azteca","Nórdica","Eslava","Romana","Zoroastriana y oriental","Otra"],
    areaReset:"Todas las áreas",
    original:"Audio original",allAudio:"Todos los idiomas",order:"Orden",forYou:"Para mí",series:"Por series",newest:"Recientes",
    saved:"Guardados",save:"Guardar",unsave:"Quitar",dismiss:"No me interesa",
    restore:"Restaurar ocultos",reset:"Borrar guardados",
    note:"Recomendamos por objetivo y vídeos guardados, nunca por resultados de pruebas. Los ID guardados permanecen en este navegador.",
    result:"Tema elegido",allResult:"Vídeos sugeridos",empty:"No hay vídeos con estos filtros. Prueba otro objetivo.",
  },
} as const;
const safeId=(x:unknown):x is string=>typeof x==="string"&&x.length>0&&x.length<=180;
export function VideoDiscovery({locale,videos,variant="library",subtitle,navigation,featured,featuredAudioLanguage,embedded=false,academyPracticeOnly=false}:{locale:PublicLocale;videos:LibraryFeedItem[];variant?:"library"|"mytube";subtitle?:string;navigation?:{back:string;library:string};featured?:ReactNode;featuredAudioLanguage?:LibraryFeedItem["audioLanguage"];embedded?:boolean;academyPracticeOnly?:boolean}){
  const t=labels[locale];
  const scopedAcademy=embedded&&variant==="mytube"&&academyPracticeOnly;
  const [area,setArea]=useState("all");
  const [goal,setGoal]=useState("all");
  // Public guest-chat referrals can preselect only a reviewed category.
  useEffect(()=>{
    if(variant!=="mytube"||scopedAcademy)return;
    const requested=new URLSearchParams(window.location.search).get("goal");
    if(requested&&VIDEO_GOALS.includes(requested))setGoal(requested);
  },[variant,scopedAcademy]);
  const [contentType,setContentType]=useState("all");
  const [direction,setDirection]=useState("all");
  const [tradition,setTradition]=useState("all");
  const [language,setLanguage]=useState<string>(academyVideoInitialAudioLanguage(scopedAcademy,Boolean(featured),featuredAudioLanguage)??(variant==="mytube"?locale:"all"));
  const [sort,setSort]=useState<Order>("for-you");
  const [savedOnly,setSavedOnly]=useState(false);
  const [savedIds,setSavedIds]=useState<string[]>([]);
  const [hiddenIds,setHiddenIds]=useState<string[]>([]);
  const [search,setSearch]=useState("");
  const [searchOpen,setSearchOpen]=useState(false);
  const searchInput=useRef<HTMLInputElement>(null);
  useEffect(()=>{if(searchOpen)searchInput.current?.focus();},[searchOpen]);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [source,setSource]=useState("all");
  const [period,setPeriod]=useState("all");
  const [durationRange,setDurationRange]=useState("all");
  const [formatMode,setFormatMode]=useState<MyTubeFormat>("practices");
  const [practiceCollectionId,setPracticeCollectionId]=useState("all");
  const [myVideoCategory,setMyVideoCategory]=useState("all");
  const [mytubeCategoryId,setMyTubeCategoryId]=useState("all");
  const [mytubeSubcategoryId,setMyTubeSubcategoryId]=useState("all");
  const [mytubeTopicId,setMyTubeTopicId]=useState("all");
  const [mytubeScenarioId,setMyTubeScenarioId]=useState("all");
  const [mytubeMotifId,setMyTubeMotifId]=useState("all");
  const [mytubeStyleId,setMyTubeStyleId]=useState("all");
  const mytubeCategories=listMyTubeCategories(locale);
  const mytubeSubcategories=mytubeCategoryId==="all"?[]:listMyTubeSubcategories(mytubeCategoryId,locale);
  const mytubeTopics=mytubeCategoryId==="all"||mytubeSubcategoryId==="all"?[]:listMyTubeTopics(mytubeCategoryId,mytubeSubcategoryId,locale);
  const mytubeScenarios=mytubeTopicId==="all"?[]:listMyTubeScenarios(mytubeTopicId,locale);
  const mytubeScenarioPhotos=mytubeScenarioId==="all"?[]:getMyTubeScenarioPhotos(mytubeScenarioId);
  const mytubeMotifs=mytubeScenarioId==="all"?[]:listMyTubeScenarioMotifs(mytubeScenarioId,locale);
  const mytubeStyles=mytubeScenarioId==="all"?[]:listMyTubeStyles(locale);
  const motifCoverage=Object.fromEntries(mytubeMotifs.map(motif=>[
    motif.id,videos.filter(video=>video.mytubeVisualTagEvidence==="explicit_human_review"&&
      video.mytubeMotifIds?.includes(motif.id)).length]));
  const styleCoverage=Object.fromEntries(mytubeStyles.map(style=>[
    style.id,videos.filter(video=>video.mytubeVisualTagEvidence==="explicit_human_review"&&
      video.mytubeStyleIds?.includes(style.id)).length]));
  useEffect(()=>{
    try{
      const value:unknown=JSON.parse(window.localStorage.getItem(STORAGE_KEY)||"[]");
      if(Array.isArray(value))setSavedIds(value.filter(safeId).slice(0,200));
    }catch{ /* Private mode may disallow storage; public catalog still works. */ }
  },[]);
  const save=(id:string)=>{
    if(!safeId(id))return;
    setSavedIds(current=>{
      const next=current.includes(id)?current.filter(x=>x!==id):[...current.filter(x=>x!==id),id].slice(-200);
      try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(next));}catch{}
      return next;
    });
  };
  const reset=()=>{
    setSavedIds([]);setSavedOnly(false);
    try{window.localStorage.removeItem(STORAGE_KEY);}catch{}
  };
  const dismiss=(id:string)=>{
    if(safeId(id))setHiddenIds(current=>[...current.filter(x=>x!==id),id].slice(-200));
  };
  const sources=useMemo(()=>[...new Set(videos
    .map(item=>item.sourceLabel||item.author||"").filter(Boolean))].sort((a,b)=>a.localeCompare(b,locale)),
    [videos,locale]);
  const durationsAvailable=videos.some(item=>Number.isFinite(item.durationVerifiedSeconds) &&
    (item.durationVerifiedSeconds??0)>0);
  const periodsAvailable=videos.some(item=>Boolean(item.publishedAt));
  const sourceVideos=useMemo(()=>{
    const needle=search.trim().toLocaleLowerCase(locale);
    const cutoff=Date.now()-365*24*60*60*1000;
    return videos.filter(item=>{
      // Editorial format uses published video intent; unknown length is eligible.
      if(variant==="mytube"){
        if(!matchesMyTubeShelf(item,formatMode)||!matchesMyVideoCategory(item,myVideoCategory))return false;
        // Filter before collection counts, not only at final ranking.
        if(language!=="all"&&item.audioLanguage!==language)return false;
      }
      if(needle && ![item.title,item.description,item.sourceLabel||"",item.author||"",item.seriesTitle||"",item.topicTags?.join(" ")||""]
          .join(" ").toLocaleLowerCase(locale).includes(needle))return false;
      if(source!=="all" && (item.sourceLabel||item.author||"")!==source)return false;

      if(mytubeCategoryId!=="all"||mytubeSubcategoryId!=="all"||mytubeTopicId!=="all"||mytubeScenarioId!=="all"){
        const rankTags=item.mytubeRankings;
        const categories=item.mytubeCategoryCandidates;
        if(Array.isArray(rankTags)&&Array.isArray(categories)){
          // Canonical ranked tags take precedence over coarse legacy words.
          if(mytubeCategoryId!=="all"&&!categories.some(x=>x.categoryId===mytubeCategoryId&&x.score>=40))return false;
          if(mytubeSubcategoryId!=="all"&&!rankTags.some(x=>x.subcategoryId===mytubeSubcategoryId&&x.score>=65))return false;
          if(mytubeTopicId!=="all"&&!rankTags.some(x=>x.topicId===mytubeTopicId&&x.score>=65))return false;
          if(mytubeScenarioId!=="all"&&!rankTags.some(x=>
            x.topicId===mytubeTopicId&&x.scenarios.some(s=>s.scenarioId===mytubeScenarioId&&s.score>=65)))return false;
        }else{
          if(mytubeScenarioId!=="all")return false;
        if(mytubeCategoryId!=="all"||mytubeSubcategoryId!=="all"||mytubeTopicId!=="all"){
          const taxonomyItem=item as LibraryFeedItem & {mytubeCategoryIds?:string[];mytubeSubcategoryIds?:string[];mytubeTopicIds?:string[]};
          const tags=Array.isArray(item.topicTags)?item.topicTags:[];
          const text=[item.title,item.description||"",item.seriesTitle||""].join(" ").toLocaleLowerCase(locale);
          const categoryTags:Record<string,string[]> = {
            "goals-money":["business","money","goals","meaning","work","personal_growth"],
            "love-relationships":["relationships","love","connection","family"],
            "energy-confidence":["energy","health","body","meaning","recovery","confidence"],
            "stress-anxiety":["stress","health","emotions","recovery","anxiety","trauma"],
          };
          const subcategoryTags:Record<string,string[]> = {
            "purpose-development":["meaning","goals","life","personal_growth"],
            "goal-achievement":["goals","work","meaning"],
            "money-abundance":["money","business"],
            "business-career":["business","work"],
            "loneliness-breakups":["relationships","love","connection"],
            "finding-love":["relationships","love"],
            "couple-relationships":["relationships","love","connection"],
            "intimacy-family":["relationships","love","family","connection"],
            "stress-fatigue":["energy","health","recovery","body"],
            "body-health":["health","body","energy"],
            "vital-energy":["energy","recovery"],
            "confidence-calm":["confidence","meaning","goals","relationships"],
            "stress-burnout":["stress","emotions","recovery","health"],
            "anxiety-fears":["stress","emotions","health"],
            "psychological-trauma":["emotions","relationships","meaning","health"],
            "depression-apathy":["emotions","recovery","health"],
          };
          if(mytubeCategoryId!=="all"){
            const explicit=Array.isArray(taxonomyItem.mytubeCategoryIds)?taxonomyItem.mytubeCategoryIds:[];
            const allowed=categoryTags[mytubeCategoryId]||[];
            if(!explicit.includes(mytubeCategoryId)&&!tags.some(tag=>allowed.includes(tag)))return false;
          }
          if(mytubeSubcategoryId!=="all"){
            const explicit=Array.isArray(taxonomyItem.mytubeSubcategoryIds)?taxonomyItem.mytubeSubcategoryIds:[];
            const allowed=subcategoryTags[mytubeSubcategoryId]||[];
            if(!explicit.includes(mytubeSubcategoryId)&&!tags.some(tag=>allowed.includes(tag)))return false;
          }
          if(mytubeTopicId!=="all"){
            const explicit=Array.isArray(taxonomyItem.mytubeTopicIds)?taxonomyItem.mytubeTopicIds:[];
            const found=getMyTubeTopic(mytubeTopicId);
            const terms=found?[found.topic.label[locale],...found.topic.searchIntent[locale]]:[];
            const legacyTags=found?.topic.legacyTags||[];
            const tagMatch=tags.some(tag=>legacyTags.includes(tag));
            if(!explicit.includes(mytubeTopicId)&&!tagMatch&&!terms.some(term=>text.includes(term.toLocaleLowerCase(locale))))return false;
          }
        }
        }
      }

      if(!videoMatchesMyTubeVisualFilter(item,{
        motifId:mytubeMotifId==="all"?null:mytubeMotifId,
        styleId:mytubeStyleId==="all"?null:mytubeStyleId,
      }))return false;
      if(period!=="all"){
        const date=item.publishedAt?Date.parse(item.publishedAt):NaN;
        if(!Number.isFinite(date))return false;
        const year=new Date(date).getUTCFullYear();
        if(period==="past-year" && date<cutoff)return false;
        if(period==="2020s" && (year<2020||year>=2030))return false;
        if(period==="2010s" && (year<2010||year>=2020))return false;
        if(period==="2000s" && (year<2000||year>=2010))return false;
      }
      if(durationRange!=="all"){
        const seconds=item.durationVerifiedSeconds;
        if(!Number.isFinite(seconds)||!seconds||seconds<=0)return false;
        if(durationRange==="under4" && seconds>=240)return false;
        if(durationRange==="under15" && seconds>900)return false;
        if(durationRange==="4to20" && (seconds<240||seconds>1200))return false;
        if(durationRange==="20to60" && (seconds<=1200||seconds>3600))return false;
        if(durationRange==="over60" && seconds<=3600)return false;
      }
      return true;
    });
  },[videos,search,source,period,durationRange,formatMode,variant,locale,language,mytubeCategoryId,mytubeSubcategoryId,mytubeTopicId,mytubeScenarioId,mytubeMotifId,mytubeStyleId,myVideoCategory]);
  const practiceCollections=useMemo(()=>formatMode==="practices"?
    listMyTubePracticeCollections(sourceVideos,locale):[],[sourceVideos,locale,formatMode]);
  const activePracticeCollection=practiceCollections.some(item=>item.id===practiceCollectionId)
    ?practiceCollectionId:"all";
  const collectionVideos=useMemo(()=>
    variant==="mytube"&&formatMode==="practices"&&activePracticeCollection!=="all"
      ?sourceVideos.filter(item=>matchesMyTubePracticeCollection(item,activePracticeCollection))
      :sourceVideos,[sourceVideos,variant,formatMode,activePracticeCollection]);
  const ordered=useMemo(()=>{
    const matches=rankDiscoveryVideos(collectionVideos,{
      goal,area,contentType,direction,tradition,language,savedIds,hiddenIds,savedOnly,sort,
    });
    if(variant==="mytube"&&formatMode==="courses")return sortMyTubeCourseLessons(matches);
    if(variant==="mytube"&&formatMode==="masters")return sortMyTubeMasterPresentations(matches);
    if(variant!=="mytube"||[mytubeCategoryId,mytubeSubcategoryId,mytubeTopicId,mytubeScenarioId].every(id=>id==="all"))return matches;
    const score=(video:LibraryFeedItem)=>{
      if(mytubeScenarioId!=="all")return Math.max(0,...(video.mytubeRankings||[]).flatMap(topic=>
        topic.scenarios.filter(s=>s.scenarioId===mytubeScenarioId).map(s=>s.score)));
      if(mytubeTopicId!=="all")return Math.max(0,...(video.mytubeRankings||[]).filter(t=>t.topicId===mytubeTopicId).map(t=>t.score));
      if(mytubeSubcategoryId!=="all")return Math.max(0,...(video.mytubeRankings||[]).filter(t=>t.subcategoryId===mytubeSubcategoryId).map(t=>t.score));
      return Math.max(0,...(video.mytubeCategoryCandidates||[]).filter(t=>t.categoryId===mytubeCategoryId).map(t=>t.score));
    };
    return matches.map((item,index)=>({item,index,score:score(item)}))
      .sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.item);
  },[collectionVideos,goal,area,contentType,direction,tradition,language,savedIds,hiddenIds,savedOnly,sort,
    variant,formatMode,mytubeCategoryId,mytubeSubcategoryId,mytubeTopicId,mytubeScenarioId]);
  // The compact bar displays the current 4-level editorial path without
  // occupying space needed by the video thumbnails. Only approved public
  // videos are filtered; the 256 scenario concepts are not playable assets.
  const activeMyTubePath=[
    mytubeCategories.find(item=>item.id===mytubeCategoryId)?.label,
    mytubeSubcategories.find(item=>item.id===mytubeSubcategoryId)?.label,
    mytubeTopics.find(item=>item.id===mytubeTopicId)?.label,
    mytubeScenarios.find(item=>item.id===mytubeScenarioId)?.label,
    mytubeMotifs.find(item=>item.id===mytubeMotifId)?.label,
    mytubeStyles.find(item=>item.id===mytubeStyleId)?.label,
  ].filter(Boolean).join(" › ")||t.mytubeAny;
  const index=VIDEO_GOALS.indexOf(goal);
  // Show third-party recommendations only after the complete owned MyTube feed.
  // The external API has only coarse shelf/category/collection/goal/language
  // scope. Do not silently relax an active independent or detailed filter.
  const youtubeContinuation=!scopedAcademy&&variant==="mytube"&&myVideoCategory==="all"&&formatMode!=="all"&&!savedOnly&&source==="all"&&!search.trim()
    &&area==="all"&&contentType==="all"&&direction==="all"&&tradition==="all"&&period==="all"&&durationRange==="all"
    &&mytubeSubcategoryId==="all"&&mytubeTopicId==="all"&&mytubeScenarioId==="all"&&mytubeMotifId==="all"&&mytubeStyleId==="all"
    ?<MyTubeYoutubeContinuation
      key={[formatMode,mytubeCategoryId,mytubeSubcategoryId,mytubeTopicId,activePracticeCollection,goal,language].join(":")}
      locale={locale} shelf={formatMode} category={mytubeCategoryId}
      collection={activePracticeCollection} goal={goal} language={language}
      excludedIds={videos.map(item=>item.youtubeId||"").filter(Boolean)}/>:null;
  const compactMyVideo=embedded&&variant==="mytube";
  const topicTabs=<div className={styles.mytubeCategoryRail} data-myvideo-category-rail role="group" aria-label={t.mytubeCategoryTitle}>
        <button type="button" data-myvideo-category="all" aria-pressed={myVideoCategory==="all"} onClick={()=>{setMyVideoCategory("all");setPracticeCollectionId("all");}}>{t.durationAll}</button>
        {MY_VIDEO_CATEGORIES.map(category=><button key={category.id} type="button" data-myvideo-category={category.id}
          aria-pressed={myVideoCategory===category.id} onClick={()=>{setMyVideoCategory(category.id);setPracticeCollectionId("all");setMyTubeCategoryId("all");setMyTubeSubcategoryId("all");setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");setGoal("all");setArea("all");setDirection("all");setTradition("all");}}>{category.label[locale]}</button>)}
      </div>;
  const formatTabs=<div className={styles.mytubeFormatTabs} data-mytube-format-tabs role="group"
        aria-label={t.formatTitle}>
        {(["all","practices","courses","videos","masters"] as const).map(mode=><button type="button" key={mode}
          data-mytube-format-mode={mode} aria-pressed={formatMode===mode}
          onClick={()=>{setFormatMode(mode);setPracticeCollectionId("all");setMyTubeCategoryId("all");setMyTubeSubcategoryId("all");
            setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");
            setMyTubeStyleId("all");setContentType("all");setDirection("all");setTradition("all");
            setDurationRange("all");
            // A filter from the previous shelf must not silently hide course episodes.
            setGoal("all");setArea("all");setSource("all");setPeriod("all");
            setSearch("");setSavedOnly(false);setHiddenIds([]);
            setSort(mode==="courses"?"series":"for-you");}}>
          {mode==="all"?t.durationAll:mode==="practices"?t.mytubePractices:mode==="courses"?t.mytubeCourses:mode==="masters"?t.mytubeMasters:t.mytubeVideos}
        </button>)}
      </div>;
  const practiceGoals=<div className={styles.mytubeCategoryRail} data-mytube-category-row
        data-mytube-category-rail data-mytube-categories role="group" aria-label={t.mytubeCategoryTitle}>
        <button type="button" data-mytube-category="all" aria-pressed={mytubeCategoryId==="all"}
          onClick={()=>{setMyTubeCategoryId("all");setPracticeCollectionId("all");setMyTubeSubcategoryId("all");setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>
          {t.durationAll}
        </button>
        {mytubeCategories.map(item=><button key={item.id} type="button"
          data-mytube-category={item.id} aria-pressed={mytubeCategoryId===item.id}
          onClick={()=>{setMyTubeCategoryId(item.id);setPracticeCollectionId("all");setMyTubeSubcategoryId("all");setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>
          {item.label}
        </button>)}
      </div>;
  const practiceShelf=formatMode==="practices"&&practiceCollections.length>0?<section className={styles.mytubePracticeCollections}
        data-mytube-practice-collections aria-label={t.practiceCollectionsTitle}>
        <strong className={styles.mytubeCollectionHeading}>{t.practiceCollectionsTitle}</strong>
        <div className={styles.mytubeCollectionGrid} role="group" aria-label={t.practiceCollectionsTitle}>
          {practiceCollections.map(collection=><button type="button" key={collection.id}
            data-mytube-practice-collection={collection.id}
            aria-pressed={activePracticeCollection===collection.id}
            onClick={()=>setPracticeCollectionId(value=>value===collection.id?"all":collection.id)}>
            <span className={styles.mytubeCollectionIcon} aria-hidden="true">{collection.icon}</span>
            <span className={styles.mytubeCollectionLabel}>{collection.label}</span>
            <span className={styles.mytubeCollectionCount}>{collection.count}</span>
          </button>)}
        </div>
      </section>:null;
  const inlineCollections=compactMyVideo&&!scopedAcademy&&practiceShelf?<details className={styles.embeddedCollections}
    data-myvideo-compact-collections><summary>{t.practiceCollectionsTitle}</summary>{practiceShelf}</details>:undefined;
  return <div className={[styles.wrapper,variant==="mytube"&&styles.mytube,variant==="mytube"&&embedded&&styles.academyEmbedded].filter(Boolean).join(" ")} data-hh-video-discovery="v1" data-discovery-variant={variant}>
    {variant==="mytube"&&<>
      <header className={styles.mytubeHeader} data-mytube-header>
        {!embedded&&<Link className={styles.mytubeBack} href={"/"+locale+"/holistic-support/mandala"} prefetch={false}
          aria-label={navigation?.back||"Video Studio"}><ArrowLeft size={22} aria-hidden="true"/></Link>}
        {embedded ? <div className={styles.mytubeBrand} aria-label="MyVideo">
          <span className={styles.mytubePlayMark}><Play size={16} fill="currentColor" aria-hidden="true"/></span>
          <strong>MyVideo</strong>
        </div> : <HolisticHouseBrand locale={locale} section="MYTUBE" dark />}
        <div className={styles.mytubeHeaderControls} data-mytube-toolbar>
          <label className={styles.mytubeLanguageSelect} data-mytube-language-control>
            <Globe size={18} aria-hidden="true"/>
            <span className={styles.visuallyHidden}>{t.original}</span>
            <select value={language} onChange={event=>{setLanguage(event.target.value);setPracticeCollectionId("all");}}>
              {(["all","en","ru","es"] as const).map(value=><option key={value} value={value}
                data-mytube-audio-language={value}>{value==="all"?t.durationAll:value.toUpperCase()}</option>)}
            </select>
          </label>
          <button type="button" className={styles.mytubeIconButton} data-mytube-search-toggle
            aria-label={t.searchLabel} aria-expanded={searchOpen} aria-controls="mytube-search-panel"
            onClick={()=>{if(searchOpen)setSearch("");setSearchOpen(value=>!value);}}>
            <Search size={22} aria-hidden="true"/>
          </button>
          <button type="button" data-mytube-filter-toggle className={styles.compactMoreButton}
            aria-label={t.advanced+" · "+activeMyTubePath}
            aria-expanded={filtersOpen} aria-controls="mytube-refine-controls mytube-more-controls"
            onClick={()=>setFiltersOpen(value=>!value)}>
            <Settings size={21} aria-hidden="true"/>
          </button>
        </div>
      </header>
      {!compactMyVideo&&<div className={styles.mytubeIntroBar}><p>{subtitle||t.lead}</p></div>}
      <div className={styles.mytubeSearchRow} id="mytube-search-panel" hidden={!searchOpen}>
        <label className={styles.topSearch}>
          <Search size={20} aria-hidden="true"/>
          <span className={styles.visuallyHidden}>{t.searchLabel}</span>
          <input ref={searchInput} type="search" data-mytube-search maxLength={120} value={search}
            placeholder={t.searchPlaceholder} onChange={event=>setSearch(event.target.value)}/>
          {search&&<button type="button" onClick={()=>setSearch("")} aria-label={t.resetFilters}>×</button>}
        </label>
      </div>
      {myVideoCategory==="all"&&(language==="all"||featuredAudioLanguage===language)&&featured}
      {!scopedAcademy&&(compactMyVideo?<>{formatTabs}{topicTabs}</>:<>{topicTabs}{formatTabs}</>)}
      {!compactMyVideo&&formatMode==="practices"&&<>{practiceGoals}{practiceShelf}</>}


    </>}
    <section className={styles.panel} aria-label={t.title} hidden={compactMyVideo&&!filtersOpen}>
      {variant!=="mytube"&&<div className={styles.intro}>
        <h2><Sparkles size={23} aria-hidden="true"/>{t.title}</h2>
        <p>{t.lead}</p>
      </div>}
      {!scopedAcademy&&<div className={styles.areaSection} data-mytube-taxonomy="v2">
        {variant!=="mytube"&&<>
          <div className={styles.groupHeading}><strong>{t.mytubeCategoryTitle}</strong></div>
          <div className={styles.taxonomyPrimary}>
            <div className={styles.lifeAreas} data-mytube-categories role="group" aria-label={t.mytubeCategoryTitle}>
              <button type="button" data-mytube-category="all" aria-pressed={mytubeCategoryId==="all"}
                onClick={()=>{setMyTubeCategoryId("all");setMyTubeSubcategoryId("all");setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{t.mytubeAny}</button>
              {mytubeCategories.map(item=><button type="button" key={item.id} data-mytube-category={item.id}
                aria-pressed={mytubeCategoryId===item.id}
                onClick={()=>{setMyTubeCategoryId(item.id);setMyTubeSubcategoryId("all");setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{item.label}</button>)}
            </div>
          </div>
        </>}
        <div id={variant==="mytube"?"mytube-refine-controls":undefined}
          className={styles.refine} hidden={variant==="mytube"&&!filtersOpen}>
        {compactMyVideo&&formatMode==="practices"&&practiceGoals}
        {mytubeCategoryId!=="all"&&variant!=="mytube"?<>
          <div className={styles.groupHeading}><strong>{t.mytubeSubcategoryTitle}</strong></div>
          <div className={styles.goals} data-mytube-subcategories role="group" aria-label={t.mytubeSubcategoryTitle}>
            <button type="button" data-mytube-subcategory="all" aria-pressed={mytubeSubcategoryId==="all"}
              onClick={()=>{setMyTubeSubcategoryId("all");setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{t.mytubeAllSubcategories}</button>
            {mytubeSubcategories.map(item=><button type="button" key={item.id} data-mytube-subcategory={item.id}
              aria-pressed={mytubeSubcategoryId===item.id} title={item.chooseWhen}
              onClick={()=>{setMyTubeSubcategoryId(item.id);setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{item.label}</button>)}
          </div>
        </>:null}
        {mytubeSubcategoryId!=="all"?<>
          <div className={styles.groupHeading}><strong>{t.mytubeTopicTitle}</strong></div>
          <div className={styles.goals} data-mytube-topics role="group" aria-label={t.mytubeTopicTitle}>
            <button type="button" data-mytube-topic="all" aria-pressed={mytubeTopicId==="all"}
              onClick={()=>{setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{t.mytubeAllTopics}</button>
            {mytubeTopics.map(item=><button type="button" key={item.id} data-mytube-topic={item.id}
              aria-pressed={mytubeTopicId===item.id} onClick={()=>{setMyTubeTopicId(item.id);setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{item.label}</button>)}
          </div>
        </>:null}
        {mytubeTopicId!=="all"?<>
          <div className={styles.groupHeading}><strong>{t.mytubeScenarioTitle}</strong></div>
          <div className={styles.goals} data-mytube-scenarios role="group" aria-label={t.mytubeScenarioTitle}>
            <button type="button" data-mytube-scenario="all" aria-pressed={mytubeScenarioId==="all"}
              onClick={()=>{setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{t.mytubeAllScenarios}</button>
            {mytubeScenarios.map(item=><button type="button" key={item.id} data-mytube-scenario={item.id}
              aria-pressed={mytubeScenarioId===item.id} title={item.creativeBrief}
              onClick={()=>{setMyTubeScenarioId(item.id);setMyTubeMotifId("all");setMyTubeStyleId("all");}}>{item.label}</button>)}
          </div>
        </>:null}
        {variant==="mytube"&&mytubeScenarioId!=="all"&&mytubeScenarioPhotos.length===6?(
          <section data-mytube-scenario-photos aria-label={locale==="ru"?"Шесть фотографий к сценарию":locale==="es"?"Seis fotos para la historia":"Six photos for this story"}
            style={{margin:"16px 0",padding:14,border:"1px solid #E9DFD1",borderRadius:20,background:"#FFFCF7"}}>
            <strong style={{display:"block",fontSize:18,color:"#143D3A"}}>
              {locale==="ru"?"6 фотографий для выбранного сюжета":locale==="es"?"6 fotos para la historia seleccionada":"6 photos for the selected story"}
            </strong>
            <p style={{margin:"6px 0 12px",fontSize:14,color:"#5D6A71"}}>
              {locale==="ru"?"Реальные фотографии, подобранные по четырём этапам сюжета. Перед монтажом проверяется загрузка каждого изображения.":locale==="es"?"Fotos reales ordenadas por cuatro escenas. Cada imagen se comprueba antes de crear el vídeo.":"Real photographs matched to four story beats. Each image is checked again before rendering."}
            </p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8}}>
              {mytubeScenarioPhotos.map((photo,index)=>
                <div key={photo.id} style={{minWidth:0}}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt={photo.labels[locale]} loading="lazy" decoding="async"
                    width={320} height={480}
                    style={{display:"block",width:"100%",height:"auto",aspectRatio:"2 / 3",objectFit:"cover",borderRadius:12,background:"#F5ECDC"}}/>
                  <small style={{display:"block",fontSize:12,lineHeight:1.35,paddingTop:4,color:"#5D6A71"}}>
                    {index+1}. {photo.labels[locale]}
                  </small>
                </div>)}
            </div>
            <Link data-mytube-use-scenario-photos prefetch={false}
              href={"/"+locale+"/holistic-support/mandala?photoScenario="+encodeURIComponent(mytubeScenarioId)}
              style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:52,marginTop:14,padding:"10px 14px",background:"#067A67",borderRadius:14,color:"white",fontWeight:700,textDecoration:"none",textAlign:"center"}}>
              {locale==="ru"?"Создать видео из этих 6 фото":locale==="es"?"Crear vídeo con estas 6 fotos":"Create a video from these 6 photos"}
            </Link>
          </section>
        ):null}
        {mytubeScenarioId!=="all"&&mytubeMotifs.length===5?<div data-mytube-visual-filter-extension>
          <div className={styles.groupHeading}><strong>{locale==="ru"?"Мотив — центральный образ":locale==="es"?"Motivo — imagen central":"Motif — central image"}</strong></div>
          <div className={styles.goals} data-mytube-motifs role="group"
            aria-label={locale==="ru"?"Мотив сценария":locale==="es"?"Motivo de la historia":"Story motif"}>
            <button type="button" data-mytube-motif="all" aria-pressed={mytubeMotifId==="all"}
              onClick={()=>setMyTubeMotifId("all")}>{t.all}</button>
            {mytubeMotifs.map(motif=><button type="button" key={motif.id}
              data-mytube-motif={motif.id} aria-pressed={mytubeMotifId===motif.id}
              disabled={!motifCoverage[motif.id]}
              title={motif.meaning} onClick={()=>setMyTubeMotifId(motif.id)}>
              {motif.label} ({motifCoverage[motif.id]||0})
            </button>)}
          </div>
          <div className={styles.groupHeading}><strong>{locale==="ru"?"Визуальный стиль (необязательно)":locale==="es"?"Estilo visual (opcional)":"Visual style (optional)"}</strong></div>
          <div className={styles.goals} data-mytube-styles role="group"
            aria-label={locale==="ru"?"Визуальный стиль":locale==="es"?"Estilo visual":"Visual style"}>
            <button type="button" data-mytube-style="all" aria-pressed={mytubeStyleId==="all"}
              onClick={()=>setMyTubeStyleId("all")}>{t.all}</button>
            {mytubeStyles.map(style=><button type="button" key={style.id}
              data-mytube-style={style.id} aria-pressed={mytubeStyleId===style.id}
              disabled={!styleCoverage[style.id]} title={style.description}
              onClick={()=>setMyTubeStyleId(style.id)}>{style.label} ({styleCoverage[style.id]||0})</button>)}
          </div>
          <p className={styles.note} data-mytube-visual-media-warning>{
            locale==="ru"?"Здесь показаны только видео с проверенной визуальной разметкой. Редакционные мотивы не означают, что подходящие MP4 уже есть.":
            locale==="es"?"Solo vídeos con etiquetas visuales revisadas; los motivos no garantizan que existan MP4 adecuados.":
            "Only videos with reviewed visual annotations are filterable; editorial motifs do not imply available MP4."
          }</p>
        </div>:null}
        </div>
      </div>}
      <div className={styles.moreControls} id={variant==="mytube"?"mytube-more-controls":undefined}
        hidden={variant==="mytube"&&!filtersOpen}>
      <div className={styles.controls}>
        {variant==="mytube"&&navigation&&<Link className={styles.mytubeLibraryLink} href={"/"+locale+"/library?view=videos"} prefetch={false}><BookOpen size={16} aria-hidden="true"/>{navigation.library}</Link>}
        {variant!=="mytube"&&<label>{t.original}
          <select value={language} onChange={event=>setLanguage(event.target.value)}>
            <option value="all">{t.allAudio}</option><option value="ru">Русский</option>
            <option value="en">English</option><option value="es">Español</option>
          </select>
        </label>}
        {!(variant==="mytube"&&formatMode==="courses")&&<label>{t.order}
          <select value={sort} onChange={event=>setSort(event.target.value as Order)}>
            <option value="for-you">{t.forYou}</option>
            <option value="series">{t.series}</option>
            <option value="newest">{t.newest}</option>
          </select>
        </label>}
        <button type="button" className={styles.saved} aria-pressed={savedOnly}
          onClick={()=>setSavedOnly(value=>!value)}>
          <Bookmark size={16} aria-hidden="true"/>{t.saved}{savedIds.length?" ("+savedIds.length+")":""}
        </button>
      </div>
      <details className={styles.advanced}>
        <summary>{t.advanced}</summary>
        <div className={styles.advancedControls}>
          <label>{t.contentTitle}
            <select value={contentType} onChange={event=>setContentType(event.target.value)}>
              <option value="all">{t.all}</option>
              {VIDEO_CONTENT_TYPES.map((id,i)=><option key={id} value={id}>{t.types[i]}</option>)}
            </select>
          </label>
          <label>{t.directionTitle}
            <select value={direction} onChange={event=>{
              setDirection(event.target.value);setTradition("all");
            }}>
              <option value="all">{t.all}</option>
              {VIDEO_DIRECTIONS.map((id,i)=><option key={id} value={id}>{t.directions[i]}</option>)}
            </select>
          </label>
          {(direction==="temple"||direction==="magical")&&<label>{t.traditionTitle}
            <select value={tradition} onChange={event=>setTradition(event.target.value)}>
              <option value="all">{t.all}</option>
              {VIDEO_TRADITIONS.map((id,i)=><option key={id} value={id}>{t.traditions[i]}</option>)}
            </select>
          </label>}
          {variant==="mytube" && sources.length>0 && <label>{t.sourceTitle}
            <select data-mytube-source value={source} onChange={event=>setSource(event.target.value)}>
              <option value="all">{t.sourceAll}</option>
              {sources.map(value=><option key={value} value={value}>{value}</option>)}
            </select>
          </label>}
          {variant==="mytube" && periodsAvailable && <label>{t.periodTitle}
            <select data-mytube-period value={period} onChange={event=>setPeriod(event.target.value)}>
              <option value="all">{t.all}</option>
              {["past-year","2020s","2010s","2000s"].map((id,i)=>
                <option key={id} value={id}>{t.periodOptions[i]}</option>)}
            </select>
          </label>}
          {(variant==="mytube"||durationsAvailable) && <label>{t.durationTitle}
            <select data-mytube-duration value={durationRange} disabled={!durationsAvailable}
              onChange={event=>setDurationRange(event.target.value)}>
              <option value="all">{t.all}</option>
              {["under4","under15","4to20","20to60","over60"].map((id,i)=>
                <option key={id} value={id}>{t.durationOptions[i]}</option>)}
            </select>
          </label>}
        </div>
      </details>
      {(hiddenIds.length>0||savedIds.length>0)&&<div className={styles.reset}>
        {hiddenIds.length>0&&<button type="button" onClick={()=>setHiddenIds([])}>
          <RotateCcw size={15} aria-hidden="true"/>{t.restore} ({hiddenIds.length})
        </button>}
        {savedIds.length>0&&<button type="button" onClick={reset}>{t.reset}</button>}
      </div>}
      {variant==="mytube" && <button type="button" className={styles.clearFilters}
        onClick={()=>{setArea("all");setGoal("all");setMyTubeCategoryId("all");setMyTubeSubcategoryId("all");setMyTubeTopicId("all");setMyTubeScenarioId("all");setMyTubeMotifId("all");setMyTubeStyleId("all");setContentType("all");setDirection("all");
          setTradition("all");setLanguage(locale);setSource("all");setPeriod("all");
          setDurationRange("all");setFormatMode("practices");setMyVideoCategory("all");setPracticeCollectionId("all");setSearch("");setSort("for-you");setSavedOnly(false);}}>
        <RotateCcw size={15} aria-hidden="true"/>{t.resetFilters}
      </button>}
      <p className={styles.note}>{t.note}</p>
      </div>
    </section>
    {variant==="mytube"&&formatMode==="courses" ?
      <MyTubeCoursePlaylists locale={locale} items={ordered} savedVideoIds={savedIds} onToggleSaved={save} afterAllVisible={youtubeContinuation}/> : <>
    <div className={compactMyVideo?styles.visuallyHidden:styles.results} aria-live="polite">
      <span>{variant==="mytube"?(formatMode==="all"?t.durationAll:formatMode==="practices"?t.mytubePractices:formatMode==="courses"?t.mytubeCourses:formatMode==="masters"?t.mytubeMasters:t.mytubeVideos):area!=="all"?t.areas[VIDEO_LIFE_AREAS.indexOf(area)]:index>0?t.result+": "+t.goals[index]:t.allResult}</span><span data-mytube-result-count={variant==="mytube"?"true":undefined}>{ordered.length}</span>
    </div>
    {ordered.length===0?<><p className={styles.empty} data-mytube-empty={variant==="mytube"?"true":undefined}>
      {variant==="mytube"&&formatMode==="courses"?t.courseNone:
        variant==="mytube"&&formatMode==="masters"?t.masterNone:
        variant==="mytube"&&formatMode==="practices"?(videos.some(item=>matchesMyTubeShelf(item,"practices"))?t.practiceFilteredNone:t.practiceNone):t.empty}</p>{inlineCollections}</>:
      <LibraryFeed locale={locale} items={ordered} videosOnly preserveOrder afterFirstVideo={inlineCollections}
        videoLayout={variant==="mytube"?"mytube":"default"}
        mytubeShelf={variant==="mytube"?formatMode:undefined}
        mytubeFocus={variant==="mytube"?{
          categoryId:mytubeCategoryId,subcategoryId:mytubeSubcategoryId,
          topicId:mytubeTopicId,scenarioId:mytubeScenarioId,
        }:undefined}
        savedVideoIds={savedIds} onToggleSaved={save} onDismissVideo={dismiss}
        saveText={t.save} unsaveText={t.unsave} dismissText={t.dismiss}/>}
    </>}
    {variant==="mytube"&&formatMode!=="courses"&&youtubeContinuation}
  </div>;
}
