/**
 * Favorites & History Page - ParkKeeper Design Style
 * 收藏與歷史記錄頁面 - ParkKeeper 設計風格
 *
 * @description Favorites and conversion history page with ParkKeeper design style.
 *              Only favorite currencies support drag-and-drop reordering.
 *              收藏與歷史記錄頁面，採用 ParkKeeper 設計風格。
 *              只有收藏貨幣支援拖曳排序；非收藏貨幣不可拖曳，也不會被隱式加入收藏。
 * @version 3.0.0
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { CurrencySearch } from '../features/ratewise/components/CurrencySearch';
import { useCurrencySearch } from '../features/ratewise/useCurrencySearch';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
  type DroppableProvided,
  type DroppableStateSnapshot,
  type DraggableProvided,
  type DraggableStateSnapshot,
} from '@hello-pangea/dnd';
import { motion } from 'motion/react';
import { AlertCircle, RefreshCw, Star, Clock, Trash2, GripVertical } from 'lucide-react';
import { segmentedSwitch, transitions } from '../config/animations';
import { ConversionHistory } from '../features/ratewise/components/ConversionHistory';
import { SEOHelmet } from '../components/SEOHelmet';
import { useFxBoardRates } from '../features/ratewise/hooks/useFxBoardRates';
import { useCurrencyConverter } from '../features/ratewise/hooks/useCurrencyConverter';
import { FavoritesSkeleton } from '../components/SkeletonLoader';
import { APP_ONLY_PAGE_SEO } from '../config/seo-metadata';
import { CURRENCY_DEFINITIONS } from '../features/ratewise/constants';
import type { CurrencyCode, ConversionHistoryEntry } from '../features/ratewise/types';
import { useConverterStore } from '../stores/converterStore';
import { getAllCurrenciesSorted, reorderFavoritesOnDragEnd } from './favorites-utils';

export default function Favorites() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isTestEnv = import.meta.env.MODE === 'test';
  const [isHydrated, setIsHydrated] = useState(isTestEnv);
  const { query, setQuery, matches, filtering } = useCurrencySearch();
  const clearDialog = useRef<HTMLDialogElement>(null);
  const emptyAction = useRef<HTMLButtonElement>(null);
  const [activeTab, setActiveTab] = useState<'favorites' | 'history'>('favorites');

  // rateType 共用 converterStore，避免本頁與 RateWise/MultiConverter 之間漂移。
  const rateType = useConverterStore((state) => state.rateType);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- SSR hydration marker
    setIsHydrated(true);
  }, []);

  const { isLoading: ratesLoading, error: ratesError } = useFxBoardRates();

  const {
    favorites,
    fromCurrency,
    toCurrency,
    history,
    toggleFavorite,
    reorderFavorites,
    clearAllHistory,
    reconvertFromHistory,
    setFromCurrency,
    setToCurrency,
  } = useCurrencyConverter({ rateType, mode: 'single' });

  /** 取得所有貨幣列表（已收藏 + 未收藏） */
  const allCurrencies = getAllCurrenciesSorted(favorites);
  const results = allCurrencies.filter(matches);
  const visibleHistory = filtering
    ? history.filter((entry) => matches(entry.from) || matches(entry.to))
    : history;

  /**
   * 處理拖曳結束事件
   *
   * 排序合約由 reorderFavoritesOnDragEnd 實作：
   * 只有收藏幣可排序；TWD 與非收藏幣拖曳一律忽略（防禦性，isDragDisabled 已擋）。
   */
  const handleDragEnd = useCallback(
    (result: DropResult) => {
      if (filtering || !result.destination) return;
      if (result.source.index === result.destination.index) return;

      const draggedCode = allCurrencies[result.source.index];
      if (!draggedCode) return;

      const newFavorites = reorderFavoritesOnDragEnd(
        favorites,
        draggedCode,
        result.destination.index,
      );
      if (!newFavorites) return;

      reorderFavorites(newFavorites);
    },
    [allCurrencies, favorites, filtering, reorderFavorites],
  );

  const handleReconvert = useCallback(
    (entry: ConversionHistoryEntry) => {
      reconvertFromHistory(entry);
      navigate('/', { state: { historyTimestamp: entry.timestamp } });
    },
    [reconvertFromHistory, navigate],
  );

  const handleFavoriteClick = useCallback(
    (code: CurrencyCode) => {
      // 固定基準幣也可換算。選 TWD 時沿用上次外幣，避免形成 TWD → TWD。
      const foreign = fromCurrency !== 'TWD' ? fromCurrency : toCurrency;
      setFromCurrency(code === 'TWD' ? (foreign && foreign !== 'TWD' ? foreign : 'JPY') : 'TWD');
      setToCurrency(code);
      navigate('/');
    },
    [fromCurrency, toCurrency, setFromCurrency, setToCurrency, navigate],
  );

  // SSG Fix: SEOHelmet 必須在所有 early return 之前，確保 SSG 時能正確渲染 meta tags
  // @see https://vite-react-ssg.netlify.app/docs/components — Head 獨立於渲染狀態
  const seoHelmet = (
    <SEOHelmet
      title={pageSeo.title}
      description={pageSeo.description}
      pathname={pageSeo.pathname}
      robots={pageSeo.robots}
    />
  );

  if (!isHydrated) {
    return (
      <>
        {seoHelmet}
        <h1 className="sr-only">{pageSeo.title}</h1>
        <FavoritesSkeleton />
      </>
    );
  }

  if (ratesLoading && !isTestEnv) {
    return (
      <>
        {seoHelmet}
        <h1 className="sr-only">{pageSeo.title}</h1>
        <FavoritesSkeleton />
      </>
    );
  }

  if (ratesError) {
    return (
      <>
        {seoHelmet}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="card p-8 max-w-md w-full text-center">
            <AlertCircle className="text-danger mx-auto" size={48} />
            <h1 className="text-2xl font-bold text-text mt-4">{t('errors.loadingFailed')}</h1>
            <p className="text-text-muted mt-2 mb-6">{t('errors.dataLoadFailed')}</p>
            <button
              onClick={() => window.location.reload()}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl shadow-lg transition"
            >
              <RefreshCw size={18} />
              {t('errors.reload')}
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col min-h-full">
      {seoHelmet}
      <h1 className="sr-only">{pageSeo.title}</h1>
      <div className="fx-library flex-1 px-3 sm:px-5 py-4 max-w-md mx-auto w-full">
        <div className="fx-page-heading">
          <h2>{t('nav.favoritesFull')}</h2>
        </div>
        {/* Tab 切換區塊 - Segmented Switch SSOT 動畫 */}
        <section className="fx-library-tools mb-5">
          <div className={segmentedSwitch.containerClass}>
            {(
              [
                { value: 'favorites' as const, icon: Star, label: t('favorites.title') },
                { value: 'history' as const, icon: Clock, label: t('favorites.history') },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.value;
              const TabIcon = tab.icon;
              return (
                <motion.button
                  key={tab.value}
                  onClick={() => {
                    if (activeTab !== tab.value) setQuery('');
                    setActiveTab(tab.value);
                  }}
                  whileHover={{ ...segmentedSwitch.item.whileHover, opacity: 1 }}
                  whileTap={segmentedSwitch.item.whileTap}
                  animate={{ opacity: isActive ? 1 : segmentedSwitch.inactiveOpacity }}
                  transition={transitions.default}
                  className={`${segmentedSwitch.itemBaseClass} flex-col gap-1`}
                  aria-pressed={isActive}
                >
                  {isActive && (
                    <motion.div
                      layoutId="favorites-tab-indicator"
                      className={segmentedSwitch.indicatorClass}
                      transition={segmentedSwitch.indicator}
                    />
                  )}
                  <motion.div
                    animate={{ scale: isActive ? segmentedSwitch.activeIconScale : 1 }}
                    transition={transitions.default}
                  >
                    <TabIcon size={18} className={isActive ? 'text-primary' : ''} />
                  </motion.div>
                  <span className="text-sm font-semibold">{tab.label}</span>
                </motion.button>
              );
            })}
          </div>
          <CurrencySearch query={query} onChange={setQuery} />
        </section>

        {/* 所有貨幣區塊 - 收藏在上方，支援拖曳排序 */}
        {activeTab === 'favorites' && (
          <section>
            <div className="flex items-center justify-between px-2 mb-3">
              <div className="flex items-center gap-2 text-text-muted">
                <h3 className="text-label font-semibold">{t('favorites.allCurrencies')}</h3>
              </div>
              {!filtering && favorites.length > 0 && (
                <span className="text-xs text-text-muted font-medium">
                  {t('favorites.dragToReorder')}
                </span>
              )}
            </div>

            {/* 所有貨幣統一拖曳區域 */}
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="all-currencies-list">
                {(provided: DroppableProvided, snapshot: DroppableStateSnapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`fx-favorites transition-colors duration-200 ${
                      snapshot.isDraggingOver ? 'bg-primary/5' : ''
                    }`}
                  >
                    {results.map((code, index) => {
                      const isTWD = code === 'TWD';
                      const isFavorite = favorites.includes(code);
                      // 排序合約：只有收藏幣可拖曳；TWD 與非收藏幣一律停用拖曳。
                      const canDrag = !filtering && !isTWD && isFavorite;
                      return (
                        <Draggable
                          key={code}
                          draggableId={code}
                          index={index}
                          isDragDisabled={!canDrag}
                        >
                          {(provided: DraggableProvided, snapshot: DraggableStateSnapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              style={provided.draggableProps.style}
                              data-testid={`currency-row-${code}`}
                              className={`fx-favorite-row flex items-center gap-2 group ${
                                snapshot.isDragging
                                  ? 'shadow-2xl scale-[1.02] bg-surface ring-2 ring-primary/40 z-50'
                                  : 'hover:bg-primary/5'
                              }`}
                            >
                              {/* 左側：星星欄位
                               *
                               * TWD  → 固定實心星（裝飾用，非互動元素）
                               * 其他 → 可切換收藏的按鈕
                               */}
                              {isTWD ? (
                                <div
                                  className="size-11 flex-shrink-0 flex items-center justify-center"
                                  aria-hidden="true"
                                  data-testid="twd-star-fixed"
                                >
                                  <Star className="text-favorite" size={18} fill="currentColor" />
                                </div>
                              ) : (
                                <button
                                  className="size-11 flex-shrink-0 flex items-center justify-center cursor-pointer rounded-full motion-safe:active:scale-90 transition-transform"
                                  onClick={() => toggleFavorite(code)}
                                  aria-label={
                                    isFavorite
                                      ? `${t('favorites.removeFavorite')} ${code}`
                                      : `${t('favorites.addFavorite')} ${code}`
                                  }
                                  aria-pressed={isFavorite}
                                  data-testid={`star-toggle-${code}`}
                                >
                                  <Star
                                    className={
                                      isFavorite
                                        ? 'text-favorite'
                                        : 'text-text-muted hover:text-favorite transition-colors'
                                    }
                                    size={18}
                                    fill={isFavorite ? 'currentColor' : 'none'}
                                  />
                                </button>
                              )}

                              {/* 中間：貨幣資訊 + 拖曳區域
                               *
                               * TWD / 非收藏幣 → cursor-default（不可拖）
                               * 收藏幣 → dragHandleProps 套用於此區塊
                               *        使用者在 [幣別名稱] 與 [換算] 之間的任意空白處拖曳
                               *
                               * IMPORTANT: 移除 touch-none 以允許頁面滾動
                               * @hello-pangea/dnd 會自行處理觸控事件的區分（滾動 vs 拖曳）
                               * 使用 touch-manipulation 啟用瀏覽器最佳化觸控處理
                               *
                               * @see https://github.com/atlassian/react-beautiful-dnd/blob/master/docs/guides/how-we-use-dom-events.md
                               */}
                              <div
                                {...(canDrag ? provided.dragHandleProps : {})}
                                className={`flex items-center gap-2 flex-1 min-w-0 min-h-11 ${
                                  canDrag
                                    ? 'cursor-grab active:cursor-grabbing touch-manipulation'
                                    : 'cursor-default'
                                }`}
                                data-testid={isTWD ? 'twd-info' : `drag-zone-${code}`}
                              >
                                {canDrag && (
                                  <span className="sr-only">{t('favorites.dragHandle')}</span>
                                )}
                                {/* 國旗 */}
                                <span className="text-2xl w-8 text-center leading-none flex-shrink-0">
                                  {CURRENCY_DEFINITIONS[code]?.flag}
                                </span>
                                {/* 幣別名稱 */}
                                <div className="min-w-0">
                                  <div className="font-bold text-sm">{code}</div>
                                  <div className="text-xs text-text-muted">
                                    {t(`currencies.${code}`) || CURRENCY_DEFINITIONS[code]?.name}
                                    {isTWD && (
                                      <span className="ml-1">
                                        · {t('favorites.baseCurrency') || '基準幣'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {canDrag && (
                                  <GripVertical
                                    aria-hidden="true"
                                    size={16}
                                    className="ml-auto shrink-0 text-text-muted"
                                  />
                                )}
                              </div>

                              {/* 右側：換算按鈕 → 進入單幣別換算頁 */}
                              <button
                                type="button"
                                className="fx-favorite-convert"
                                onClick={() => !snapshot.isDragging && handleFavoriteClick(code)}
                                aria-label={`${t('favorites.goToConvert')} ${code}`}
                              >
                                {t('favorites.clickToConvert')}
                              </button>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {!results.length && (
                      <p role="status" className="fx-no-match">
                        {t('fxUi.noMatch')}
                      </p>
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </section>
        )}

        {/* 轉換歷史區塊 */}
        {activeTab === 'history' && (
          <section>
            <div className="flex items-center justify-between px-2 mb-3">
              <div className="flex items-center gap-2 text-text-muted">
                <h3 className="text-label font-semibold">{t('favorites.history')}</h3>
              </div>
              {!filtering && history.length > 0 && (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => clearDialog.current?.showModal()}
                  className="flex items-center gap-1 text-xs min-h-11 text-danger hover:bg-danger/10 px-2 py-1 rounded-lg transition font-bold"
                >
                  <Trash2 size={12} />
                  {t('common.clearAll')}
                </button>
              )}
            </div>

            <dialog
              ref={clearDialog}
              className="fx-clear-dialog"
              aria-labelledby="history-clear-title"
              aria-describedby="history-clear-description"
            >
              <h2 id="history-clear-title">{t('favorites.clearAllHistory')}</h2>
              <p id="history-clear-description">
                {t('favorites.clearDescription', { count: history.length })}
              </p>
              <div>
                <button type="button" onClick={() => clearDialog.current?.close()}>
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearDialog.current?.close();
                    clearAllHistory();
                    requestAnimationFrame(() => emptyAction.current?.focus());
                  }}
                >
                  {t('common.clearAll')}
                </button>
              </div>
            </dialog>
            {history.length === 0 ? (
              <div className="card p-8 text-center">
                <Clock className="w-12 h-12 text-text-muted mx-auto mb-4 opacity-30" />
                <h2 className="text-sm font-bold text-text mb-2">{t('favorites.noHistory')}</h2>
                <p className="text-sm text-text-muted mb-4">{t('favorites.noHistoryHint')}</p>
                <button
                  ref={emptyAction}
                  onClick={() => navigate('/')}
                  className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold text-xs transition hover:bg-primary-hover active:scale-[0.98]"
                >
                  {t('favorites.goToConvert')}
                </button>
              </div>
            ) : !visibleHistory.length ? (
              <p role="status" className="fx-no-match">
                {t('fxUi.noMatch')}
              </p>
            ) : (
              <ConversionHistory history={visibleHistory} onReconvert={handleReconvert} />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
const pageSeo = APP_ONLY_PAGE_SEO.favorites;
