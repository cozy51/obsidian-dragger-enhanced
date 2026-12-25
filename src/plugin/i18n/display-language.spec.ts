import { afterEach, describe, expect, it, vi } from 'vitest';
import { setDisplayLanguage, t } from './index';
import { en } from './en';
import { ja } from './ja';
import { ru } from './ru';
import { zhCn } from './zh-cn';

const mock = vi.hoisted(() => ({ language: 'en' }));
vi.mock('obsidian', () => ({ getLanguage: () => mock.language, moment: { locale: () => mock.language } }));

afterEach(() => setDisplayLanguage('auto'));

describe('display language', () => {
    it('keeps a fixed language whatever Obsidian uses', () => {
        mock.language = 'ru';
        setDisplayLanguage('ja');
        expect(t()).toBe(ja);
        setDisplayLanguage('en');
        expect(t()).toBe(en);
    });

    it('follows Obsidian when set to auto', () => {
        setDisplayLanguage('auto');
        for (const [language, strings] of [
            ['ja', ja],
            ['en', en],
            ['ru', ru],
            ['zh-TW', zhCn],
            ['fr', en],
        ] as const) {
            mock.language = language;
            expect(t()).toBe(strings);
        }
    });

    it('has a non-empty Japanese text for every string, with the same placeholders as English', () => {
        for (const [key, value] of Object.entries(en)) {
            const text = ja[key as keyof typeof ja];
            expect(text, key).toBeTruthy();
            expect(text.includes('${content}'), key).toBe(value.includes('${content}'));
        }
    });
});
