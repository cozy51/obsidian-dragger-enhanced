import { DEFAULT_HANDLE_SIZE_PX, MIN_HANDLE_SIZE_PX, MAX_HANDLE_SIZE_PX } from '../shared/constants';
import type { BlockStyleDefinition } from './block-styles';
import type { HandleBlockKind } from '../shared/block-kinds';
import type { DisplayLanguage } from './i18n';
import { DEFAULT_BLOCK_MENU_ORDERS, type BlockMenuOrders } from './block-menu-items';

export type HandleVisibilityMode = 'always' | 'hover' | 'hidden';
export type HandleIconStyle = 'dot' | 'grip-dots' | 'grip-lines' | 'square' | 'custom';
export type BlockSelectionVisualStyle = 'outline' | 'subtle' | 'filled';
export type HandleGutterPosition = 'left' | 'right';

/** One flat `showHandle…` toggle per block kind, so each is a plain settings control. */
export const HANDLE_KIND_SETTINGS = {
    paragraph: 'showHandleParagraph',
    heading: 'showHandleHeading',
    bullet: 'showHandleBullet',
    ordered: 'showHandleOrdered',
    task: 'showHandleTask',
    quote: 'showHandleQuote',
    code: 'showHandleCode',
    table: 'showHandleTable',
    callout: 'showHandleCallout',
    other: 'showHandleOther',
} as const satisfies Record<HandleBlockKind, string>;
export type HandleKindSettingKey = (typeof HANDLE_KIND_SETTINGS)[HandleBlockKind];

export interface DragNDropSettings extends Record<HandleKindSettingKey, boolean> {
    displayLanguage: DisplayLanguage;
    handleColorMode: 'theme' | 'custom';
    handleColor: string;
    handleVisibility: HandleVisibilityMode;
    handleIcon: HandleIconStyle;
    enableHandleCapsule: boolean;
    customHandleIcon: string;
    handleSize: number;
    /** Percent; 100 is fully opaque. */
    handleOpacity: number;
    handleHoverOpacity: number;
    showBlockTypeIcon: boolean;
    /** Keep handles visible and clear of the text and line numbers whatever margin the editor has. */
    autoAdjustHandlePosition: boolean;
    /** Handles on bulleted, numbered and task list items only, whatever the per-kind toggles say. */
    listOnlyMode: boolean;
    indicatorColorMode: 'theme' | 'custom';
    indicatorColor: string;
    enableMultiLineSelection: boolean;
    // Mobile: hold this long before a press becomes ready_to_drag.
    mobileDragLongPressMs: number;
    // Hold this long to enter multi-select (desktop + mobile).
    mouseRangeSelectLongPressMs: number;
    autoScrollEdgeZonePx: number;
    autoScrollMaxSpeedPx: number;
    disableMobileDragModeAfterDrop: boolean;
    enableMobileTextLongPressDrag: boolean;
    mobileDragModeToggleEnabled: boolean;
    enableBlockSelectionHighlight: boolean;
    selectionVisualStyle: BlockSelectionVisualStyle;
    handleHorizontalOffsetPx: number;
    handleGutterPosition: HandleGutterPosition;
    customBlockStyles: BlockStyleDefinition[];
    blockMenuOrders: BlockMenuOrders;
    enableActionCopyLink: boolean;
    enableActionCopy: boolean;
    enableActionCut: boolean;
    enableActionDelete: boolean;
    /** Internal: persisted settings schema version, managed by settings-migrations. */
    schemaVersion?: number;
}

/**
 * Valid [min, max, step] ranges for every numeric setting. Single source of
 * truth: the settings UI uses these as slider limits, and settings-migrations
 * uses them to clamp persisted values. Keys must stay in sync with the numeric
 * fields of DragNDropSettings.
 */
export const NUMERIC_SETTING_RANGES = {
    handleSize: { min: MIN_HANDLE_SIZE_PX, max: MAX_HANDLE_SIZE_PX, step: 1 },
    handleOpacity: { min: 0, max: 100, step: 5 },
    handleHoverOpacity: { min: 0, max: 100, step: 5 },
    handleHorizontalOffsetPx: { min: -80, max: 80, step: 1 },
    mobileDragLongPressMs: { min: 50, max: 800, step: 10 },
    mouseRangeSelectLongPressMs: { min: 50, max: 2000, step: 10 },
    autoScrollEdgeZonePx: { min: 20, max: 200, step: 4 },
    autoScrollMaxSpeedPx: { min: 4, max: 60, step: 2 },
} as const satisfies Record<string, { min: number; max: number; step: number }>;

export type NumericSettingKey = keyof typeof NUMERIC_SETTING_RANGES;

export const DEFAULT_SETTINGS: DragNDropSettings = {
    displayLanguage: 'ja',
    handleColorMode: 'theme',
    handleColor: '#8a8a8a',
    handleVisibility: 'always',
    handleIcon: 'grip-dots',
    enableHandleCapsule: true,
    customHandleIcon: 'grip-vertical',
    handleSize: DEFAULT_HANDLE_SIZE_PX,
    handleOpacity: 40,
    handleHoverOpacity: 100,
    showBlockTypeIcon: true,
    autoAdjustHandlePosition: true,
    listOnlyMode: false,
    showHandleParagraph: true,
    showHandleHeading: true,
    showHandleBullet: true,
    showHandleOrdered: true,
    showHandleTask: true,
    showHandleQuote: true,
    showHandleCode: true,
    showHandleTable: true,
    showHandleCallout: true,
    showHandleOther: true,
    indicatorColorMode: 'theme',
    indicatorColor: '#7a7a7a',
    enableMultiLineSelection: true,
    mobileDragLongPressMs: 200,
    // Slightly longer than drag-arm so multi-select is intentional, not accidental.
    mouseRangeSelectLongPressMs: 700,
    autoScrollEdgeZonePx: 60,
    autoScrollMaxSpeedPx: 12,
    disableMobileDragModeAfterDrop: true,
    enableMobileTextLongPressDrag: true,
    mobileDragModeToggleEnabled: true,
    enableBlockSelectionHighlight: true,
    selectionVisualStyle: 'subtle',
    handleHorizontalOffsetPx: 0,
    handleGutterPosition: 'left',
    customBlockStyles: [],
    enableActionCopyLink: true,
    enableActionCopy: true,
    enableActionCut: true,
    enableActionDelete: true,
    blockMenuOrders: {
        root: [...DEFAULT_BLOCK_MENU_ORDERS.root],
        heading: [...DEFAULT_BLOCK_MENU_ORDERS.heading],
        list: [...DEFAULT_BLOCK_MENU_ORDERS.list],
        callout: [...DEFAULT_BLOCK_MENU_ORDERS.callout],
        custom: [],
        actions: [...DEFAULT_BLOCK_MENU_ORDERS.actions],
    },
};
