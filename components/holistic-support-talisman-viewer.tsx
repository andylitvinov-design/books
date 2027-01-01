"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Coins, Flower2, Gem, Heart, Leaf, ShoppingBag, Sparkles, Target, UserRound, Waves, Wind, X } from "lucide-react";
import type { PublicLocale } from "@/lib/public-locales";
import { TAOIST_TALISMANS } from "@/lib/practitioners/taoist-talismans";
import { readBrowserTalismanCart, saveBrowserTalismanCart, consumeBrowserTalismanGoogleReturn } from "@/lib/practitioners/taoist-talisman-cart";
import { TaoistTalismanCart } from "@/components/taoist-talisman-cart";
import styles from "./holistic-support-talisman-viewer.module.css";

type Focus = "energy" | "money" | "relationships" | "goals" | "stress";
type Category = Focus | "balance" | "calm";
type Property = "all" | "fu-prosperity" | "fu-harmony" | "fu-balance";
// Categories are browsing intentions, not new SKUs: all point to three existing
// published Fu illustrations. Price and practitioner are never invented here.
const byGoal: Record<Category, string> = {
  energy: "fu-balance", money: "fu-prosperity",
  relationships: "fu-harmony", goals: "fu-prosperity", stress: "fu-balance",
  balance: "fu-balance", calm: "fu-balance",
};
const categoryOptions = [
  { id: "energy", Icon: Gem },
  { id: "money", Icon: Coins },
  { id: "relationships", Icon: Heart },
  { id: "goals", Icon: Target },
  { id: "stress", Icon: Wind },
  { id: "balance", Icon: Flower2 },
  { id: "calm", Icon: Waves },
] as const;

const translations = {
  en: {
    mode: "Talisman", tradition: "Tradition", daoist: "Daoist Fu",
    master: "Master", masterValue: "On request", goal: "Goal",
    goals: { energy: "Energy", money: "Money", relationships: "Relationships", goals: "Goals", stress: "Anti-stress" },
    recommended: "For your chosen focus", symbol: "Symbolic design", price: "Price confirmed by the master",
    request: "Order", requestAria: "Request talisman", detail: "Details", closeDetail: "Hide details",
    gallery: "Choose a talisman", browse: "Browse all", hideBrowse: "Close catalogue",
    previous: "Previous talisman", next: "Next talisman", selected: "Selected",
    instructions: "Swipe the main image or choose a design below.",
    note: "Illustrative designs, not ready-to-ship products. Price, availability and delivery are confirmed before payment. No promised results.",
    basketError: "Cannot save this choice on your device. Enable temporary site storage to continue.",
    dialogError: "Cannot open the request window. Please try again.",
    orderTitle: "Talisman checkout", close: "Close request",
    categoriesTitle: "Talismans", categoryLead: "Choose your intention", categoryAll: "All categories",
    nextCategory: "More categories", filtersLabel: "Talisman filters",
    categoryNames: { energy: "Strength talismans", money: "Money talismans", relationships: "Love talismans",
      goals: "Goal talismans", stress: "Calm symbols (anti-stress)", balance: "Balance talismans", calm: "Calm talismans" },
    categoryShortNames: { energy: "Strength", money: "Money", relationships: "Love",
      goals: "Goals", stress: "Anti-stress", balance: "Balance", calm: "Calm" },
    allTraditions: "All traditions", descriptionFilter: "Description", allProperties: "All themes",
    properties: { "fu-prosperity": "Prosperity", "fu-harmony": "Harmony", "fu-balance": "Balance" },
    masterNote: "No verified maker is assigned to these illustrative designs yet. The master and final details are confirmed when replying to your request.",
    illustration: "Illustrative Fu artwork", intention: "Personal intention", noMatches: "No talismans match these filters.",
  },
  ru: {
    mode: "Талисман", tradition: "Традиция", daoist: "Даосские Фу",
    master: "Мастер", masterValue: "По запросу", goal: "Цель",
    goals: { energy: "Энергия", money: "Деньги", relationships: "Отношения", goals: "Цели", stress: "Антистресс" },
    recommended: "По выбранной цели", symbol: "Символический рисунок", price: "Стоимость уточняется у мастера",
    request: "Заказать", requestAria: "Заказать талисман", detail: "Подробнее", closeDetail: "Скрыть описание",
    gallery: "Выбери талисман", browse: "Весь каталог", hideBrowse: "Свернуть каталог",
    previous: "Предыдущий талисман", next: "Следующий талисман", selected: "Выбран",
    instructions: "Листайте изображение или выберите символ ниже.",
    note: "Иллюстрации символов, не готовые изделия. Цена, наличие и доставка подтверждаются до оплаты. Без обещания результата.",
    basketError: "Не удалось сохранить выбор. Разрешите временное хранение данных сайта.",
    dialogError: "Не удалось открыть окно заказа. Повторите попытку.",
    orderTitle: "Оформление талисманов", close: "Закрыть заявку",
    categoriesTitle: "Талисманы", categoryLead: "Выбери направление энергии", categoryAll: "Все категории",
    nextCategory: "Другие категории", filtersLabel: "Фильтры талисманов",
    categoryNames: { energy: "Талисманы силы", money: "Талисманы денег", relationships: "Талисманы любви",
      goals: "Талисманы цели", stress: "Символы спокойствия", balance: "Талисманы баланса", calm: "Талисманы спокойствия" },
    categoryShortNames: { energy: "Сила", money: "Деньги", relationships: "Любовь",
      goals: "Цель", stress: "Антистресс", balance: "Баланс", calm: "Покой" },
    allTraditions: "Все традиции", descriptionFilter: "Описание", allProperties: "Все свойства",
    properties: { "fu-prosperity": "Достаток", "fu-harmony": "Гармония", "fu-balance": "Равновесие" },
    masterNote: "Автор конкретного эскиза пока не подтверждён. Мастер и условия изготовления уточняются в ответе на заявку.",
    illustration: "Эскиз символа Фу", intention: "Личное намерение", noMatches: "По выбранным условиям талисманов пока нет.",
  },
  es: {
    mode: "Talismán", tradition: "Tradición", daoist: "Fu taoísta",
    master: "Maestro", masterValue: "A consultar", goal: "Objetivo",
    goals: { energy: "Energía", money: "Dinero", relationships: "Relaciones", goals: "Metas", stress: "Antiestrés" },
    recommended: "Para tu objetivo", symbol: "Diseño simbólico", price: "Precio confirmado por el maestro",
    request: "Encargar", requestAria: "Solicitar talismán", detail: "Detalles", closeDetail: "Ocultar detalles",
    gallery: "Elige un talismán", browse: "Ver catálogo", hideBrowse: "Cerrar catálogo",
    previous: "Talismán anterior", next: "Talismán siguiente", selected: "Seleccionado",
    instructions: "Desliza la imagen o elige un diseño de abajo.",
    note: "Diseños ilustrativos, no productos listos para envío. Precio y entrega se confirman antes de pagar. Sin promesas de resultados.",
    basketError: "No se pudo guardar el diseño. Permite el almacenamiento temporal.",
    dialogError: "No se pudo abrir la solicitud. Inténtalo de nuevo.",
    orderTitle: "Finalizar compra del talismán", close: "Cerrar solicitud",
    categoriesTitle: "Talismanes", categoryLead: "Elige tu intención", categoryAll: "Todas las categorías",
    nextCategory: "Más categorías", filtersLabel: "Filtros de talismanes",
    categoryNames: { energy: "Talismanes de fuerza", money: "Talismanes de dinero", relationships: "Talismanes de amor",
      goals: "Talismanes de metas", stress: "Símbolos de calma", balance: "Talismanes de equilibrio", calm: "Talismanes de calma" },
    categoryShortNames: { energy: "Fuerza", money: "Dinero", relationships: "Amor",
      goals: "Metas", stress: "Antiestrés", balance: "Balance", calm: "Calma" },
    allTraditions: "Todas las tradiciones", descriptionFilter: "Descripción", allProperties: "Todas las cualidades",
    properties: { "fu-prosperity": "Prosperidad", "fu-harmony": "Armonía", "fu-balance": "Equilibrio" },
    masterNote: "Todavía no se ha verificado un creador para estos diseños ilustrativos. El maestro y los detalles se confirman al responder a la solicitud.",
    illustration: "Arte Fu ilustrativo", intention: "Intención personal", noMatches: "No hay talismanes con estos filtros.",
  },
} as const;

export function HolisticSupportTalismanViewer({
  locale, focus, rankedIds, catalogOpen, onToggleCatalog,
}: {
  locale: PublicLocale;
  focus: Focus;
  rankedIds?: readonly string[];
  catalogOpen: boolean;
  onToggleCatalog: () => void;
}) {
  const t = translations[locale];
  const [goal, setGoal] = useState<Category>(focus);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [basketError, setBasketError] = useState(false);
  const [dialogError, setDialogError] = useState(false);
  const [masterOpen, setMasterOpen] = useState(false);
  const [allCategoriesOpen, setAllCategoriesOpen] = useState(false);
  const [tradition, setTradition] = useState<"all" | "daoist">("all");
  const [property, setProperty] = useState<Property>("all");
  const categoryRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchOrigin = useRef<{ x: number; y: number } | null>(null);

  // Only a one-use, public catalog token is restored after existing Google
  // OAuth; the viewer stays free of private scores or browser storage calls.
  useEffect(() => {
    if (consumeBrowserTalismanGoogleReturn()) setOrderOpen(true);
  }, []);

  // WebKit may commit the React state after the touch has ended. Show the
  // native modal in the explicit user action itself, not only in an effect.
  // The effect remains necessary for the deliberate Google OAuth return.
  const showOrderDialog = () => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    try {
      if (!dialog.open) dialog.showModal();
      return dialog.open;
    } catch { return false; }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (orderOpen && !showOrderDialog()) {
      setOrderOpen(false);
      setDialogError(true);
    }
    if (!orderOpen && dialog.open) dialog.close();
  }, [orderOpen]);

  // Only three published illustrative symbols. These category and property filters
  // reuse source data; changing a filter never silently invents inventory or a price.
  const preferredId = byGoal[goal];
  const ranked = new Map((rankedIds || []).map((id, index) => [id, index]));
  const unfilteredItems = [...TAOIST_TALISMANS]
    .filter(item => property === "all" || item.id === property)
    .sort((a, b) => {
      const rank = (id: string) => (id === preferredId ? -1 : ranked.get(id) ?? 100);
      return rank(a.id) - rank(b.id);
    });
  const items = unfilteredItems;
  const chooseCategory = (category: Category) => {
    setGoal(category); setProperty("all"); setSelectedId(null); setDetailsOpen(false);
  };
  const scrollCategories = () => {
    const rail = categoryRef.current;
    if (!rail) return;
    const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8;
    rail.scrollTo({
      left: atEnd ? 0 : Math.min(rail.scrollWidth, rail.scrollLeft + rail.clientWidth * 0.8),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };
  const selected = items.find(item => item.id === selectedId) || items[0] || unfilteredItems[0];
  const heroTitle = selected[locale].title.replace(/^(Fu|Фу)\s*[·•]\s*/i, "");
  const current = items.findIndex(item => item.id === selected.id);
  const step = (delta: number) => {
    const next = items[(current + delta + items.length) % items.length];
    setSelectedId(next.id);
    setDetailsOpen(false);
  };
  const touchStart = (event: TouchEvent<HTMLElement>) => {
    const touch = event.touches[0];
    if (touch) touchOrigin.current = { x: touch.clientX, y: touch.clientY };
  };
  const touchEnd = (event: TouchEvent<HTMLElement>) => {
    const origin = touchOrigin.current;
    touchOrigin.current = null;
    const touch = event.changedTouches[0];
    if (!origin || !touch) return;
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  };
  const request = () => {
    const existing = readBrowserTalismanCart();
    if (!saveBrowserTalismanCart([...new Set([...existing, selected.id])])) {
      setBasketError(true);
      return;
    }
    setBasketError(false);
    // The quote is a user-triggered native dialog. Opening it during the
    // actual Order gesture avoids a React effect race on mobile WebKit;
    // the existing effect remains the only OAuth-return restoration path.
    // Immediate native opening preserves the real phone tap and does not
    // create a quote, payment or CRM request until the customer confirms.
    if (!showOrderDialog()) {
      setDialogError(true);
      return;
    }
    setDialogError(false);
    setOrderOpen(true);
  };

  return (
    <div className={styles.viewer} data-support-talisman-viewer
      data-talisman-request-open={orderOpen?"true":"false"}>
      <section className={styles.categorySection} data-support-talisman-category-switcher aria-label={t.categoriesTitle}>
        <div className={styles.categoryHeader}>
          <div><h2>{t.categoriesTitle}</h2><p>{t.categoryLead}</p></div>
          <button type="button" onClick={() => setAllCategoriesOpen(open => !open)}
            aria-expanded={allCategoriesOpen} aria-controls="talisman-category-options">
            {t.categoryAll}<ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.categoryFrame} data-expanded={allCategoriesOpen ? "true" : "false"}>
          <div ref={categoryRef} id="talisman-category-options" className={styles.categoryRail} role="group"
            data-support-talisman-categories data-support-talisman-filter="goal" aria-label={t.categoriesTitle}>
            {categoryOptions.map(({ id, Icon }) => (
              <button key={id} type="button" className={styles.categoryCard}
                data-support-talisman-category={id} data-category={id}
                aria-pressed={goal === id} aria-label={t.categoryNames[id]}
                title={t.categoryNames[id]} onClick={() => chooseCategory(id)}>
                <Icon size={27} aria-hidden="true" /><span aria-hidden="true">{t.categoryShortNames[id]}</span>
              </button>
            ))}
          </div>
          <button type="button" className={styles.categoryNext} aria-label={t.nextCategory}
            data-support-talisman-categories-next onClick={scrollCategories}>
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </section>
      <div className={styles.filtersStrip} role="group" aria-label={t.filtersLabel} data-support-talisman-filters>
        <button type="button" className={styles.filterChip} data-support-talisman-filter="master"
          aria-expanded={masterOpen} aria-controls="talisman-master-note" onClick={() => setMasterOpen(open => !open)}>
          <UserRound size={19} aria-hidden="true" /><span><strong>{t.master}</strong><small>{t.masterValue}</small></span>
          <ChevronDown size={17} aria-hidden="true" />
        </button>
        <label className={styles.filterChip} data-support-talisman-filter="tradition">
          <Leaf size={19} aria-hidden="true" />
          <span><strong>{t.tradition}</strong><small>{tradition === "all" ? t.allTraditions : t.daoist}</small></span>
          <select aria-label={t.tradition} value={tradition}
            onChange={event => setTradition(event.target.value as "all" | "daoist")}>
            <option value="all">{t.allTraditions}</option><option value="daoist">{t.daoist}</option>
          </select><ChevronDown size={17} aria-hidden="true" />
        </label>
        <label className={styles.filterChip} data-support-talisman-filter="description">
          <Sparkles size={19} aria-hidden="true" />
          <span><strong>{t.descriptionFilter}</strong><small>{property === "all" ? t.allProperties : t.properties[property]}</small></span>
          <select aria-label={t.descriptionFilter} value={property}
            onChange={event => { setProperty(event.target.value as Property); setSelectedId(null); setDetailsOpen(false); }}>
            <option value="all">{t.allProperties}</option>
            {TAOIST_TALISMANS.map(item => (
              <option key={item.id} value={item.id}>{t.properties[item.id as Exclude<Property, "all">]}</option>
            ))}
          </select><ChevronDown size={17} aria-hidden="true" />
        </label>
      </div>
      {!items.length && <p role="status" className={styles.filterExplainer}>{t.noMatches}</p>}
      {masterOpen && <p className={styles.filterExplainer} id="talisman-master-note" role="status">{t.masterNote}</p>}
      {items.length>0&&<section className={styles.hero} data-support-talisman={selected.id}
        aria-label={selected[locale].title} onTouchStart={touchStart} onTouchEnd={touchEnd}>
        <div className={styles.photoStage} data-support-talisman-artwork aria-hidden="true">
          <div className={styles.artworkRing}>
            <Image src={selected.image} alt="" fill priority sizes="(max-width: 640px) 44vw, 390px"
              className={styles.talismanPhoto} />
          </div>
          <span className={styles.artworkLabel}>{t.illustration}</span>
        </div>
        <div className={styles.shade} aria-hidden="true" />
        <span className={styles.modePill} data-support-talisman-mode>
          <Sparkles size={18} aria-hidden="true" />{t.mode}
        </span>
        <div className={styles.heroCopy}>
          <span className={styles.badge}><Leaf size={15} aria-hidden="true" />
            {selected.id === preferredId ? t.recommended : t.symbol}</span>
          <h2>{heroTitle}</h2>
          <p>{selected[locale].description}</p>
          <span className={styles.price}>{t.price}</span>
          <div className={styles.heroTraits}>
            <span><Leaf size={13} aria-hidden="true" />{t.daoist}</span>
            <span><Sparkles size={13} aria-hidden="true" />{t.intention}</span>
          </div>
        </div>
        {items.length > 1 && <div className={styles.carouselControls} role="group" aria-label={t.gallery}>
          <button type="button" onClick={() => step(-1)} aria-label={t.previous} data-support-talisman-prev>
            <ChevronLeft size={23} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label={t.next} data-support-talisman-next>
            <ChevronRight size={23} aria-hidden="true" />
          </button>
        </div>}
        <div className={styles.actions}>
          <button type="button" className={styles.request} data-support-talisman-request onClick={request} aria-label={t.requestAria}>
            <ShoppingBag size={23} aria-hidden="true" />{t.request}<ArrowRight size={20} aria-hidden="true" />
          </button>
          <button type="button" className={styles.details} aria-expanded={detailsOpen} aria-controls="talisman-design-details"
            onClick={() => setDetailsOpen(open => !open)}>
            {detailsOpen ? t.closeDetail : t.detail}
          </button>
        </div>
        <div className={styles.dots} role="group" aria-label={t.gallery}>
          {items.map(item => <button type="button" key={item.id}
            aria-label={item[locale].title} aria-pressed={item.id === selected.id}
            onClick={() => { setSelectedId(item.id); setDetailsOpen(false); }} />)}
        </div>
      </section>}
      {basketError && <p className={styles.error} role="alert">{t.basketError}</p>}
      {dialogError && <p className={styles.error} role="alert">{t.dialogError}</p>}
      {detailsOpen && <p id="talisman-design-details" className={styles.expandedDetails}>
        {selected[locale].description} {t.note}
      </p>}
      {items.length>0&&<section className={styles.more} aria-label={t.gallery}>
        <div className={styles.heading}>
          <h3>{t.gallery}</h3>
          <button type="button" onClick={onToggleCatalog} aria-expanded={catalogOpen}
            aria-controls="support-talisman-full-catalog">
            {catalogOpen ? t.hideBrowse : t.browse}<ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.rail} role="group" aria-label={t.instructions} data-support-talisman-rail>
          {items.map(item => <button type="button" key={item.id}
            className={styles.thumb} data-support-talisman-thumb={item.id}
            aria-pressed={item.id === selected.id} aria-label={item[locale].title}
            onClick={() => { setSelectedId(item.id); setDetailsOpen(false); }}>
            <span className={styles.thumbPhoto}><Image src={item.image} alt="" fill
              sizes="(max-width: 640px) 37vw, 200px" /></span>
            <span className={styles.thumbTitle}>{item[locale].title}</span>
            <span className={styles.thumbMarker}>{item.id === selected.id ? t.selected : t.goals[
              item.id === "fu-harmony" ? "relationships" : item.id === "fu-balance" ? "energy" : "money"
            ]}</span>
          </button>)}
        </div>
        <p className={styles.note}>{t.instructions} {t.note}</p>
      </section>}
      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="support-talisman-order-title"
        onClose={() => setOrderOpen(false)}>
        <div className={styles.dialogTop}>
          <h2 id="support-talisman-order-title">{t.orderTitle}</h2>
          <button type="button" onClick={() => setOrderOpen(false)} aria-label={t.close}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <TaoistTalismanCart locale={locale} inline />
      </dialog>
    </div>
  );
}
