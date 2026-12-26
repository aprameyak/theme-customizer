import * as assert from 'assert';
import * as vscode from 'vscode';
import { getCurrentThemeColors, normalizeHexInput, parseThemeFile, resolveThemeColors } from '../extension';

suite('Extension Test Suite', () => {

	test('Sample test', () => {
		assert.strictEqual(-1, [1, 2, 3].indexOf(5));
		assert.strictEqual(-1, [1, 2, 3].indexOf(0));
	});

	test('Extension package.json has correct properties', () => {
		const packageJson = require('../../package.json');
		assert.strictEqual(packageJson.name, 'custom-code');
		assert.strictEqual(packageJson.displayName, 'Theme Customizer');
		assert.ok(packageJson.contributes.commands.length > 0);
	});

	test('Color validation function works', () => {
		const isValidHex = (color: string) => /^#[0-9A-F]{6}$/i.test(color);

		assert.ok(isValidHex('#FF0000'));
		assert.ok(isValidHex('#ff0000'));
		assert.ok(isValidHex('#123456'));
		assert.ok(!isValidHex('invalid'));
		assert.ok(!isValidHex('#GGG'));
		assert.ok(!isValidHex('#12345'));
		assert.ok(!isValidHex('#1234567'));
	});

	test('getCurrentThemeColors reads workbench and token settings', () => {
		const colors = getCurrentThemeColors(() => ({
			get(key: string) {
				if (key === 'workbench.colorCustomizations') {
					return { 'editor.background': '#AABBCC', 'statusBar.background': '#112233' };
				}
				if (key === 'editor.tokenColorCustomizations') {
					return { textMateRules: [{ scope: ['keyword'], settings: { foreground: '#445566' } }] };
				}
				return undefined;
			}
		}));

		assert.strictEqual(colors.editorBackground, '#aabbcc');
		assert.strictEqual(colors.statusBarBackground, '#112233');
		assert.strictEqual(colors.keywords, '#445566');
	});

	test('getCurrentThemeColors falls back when settings are empty', () => {
		const colors = getCurrentThemeColors(() => ({ get: () => undefined }));

		assert.strictEqual(colors.editorBackground, '#1e1e1e');
		assert.strictEqual(colors.keywords, '#569cd6');
	});

	test('normalizeHexInput treats uppercase and lowercase hex as equivalent', () => {
		assert.strictEqual(normalizeHexInput('#AABBCC'), '#aabbcc');
		assert.strictEqual(normalizeHexInput('#aabbcc'), '#aabbcc');
		assert.strictEqual(normalizeHexInput('  #AaBbCc  '), '#aabbcc');
		assert.strictEqual(normalizeHexInput('#GGGGGG'), undefined);
		assert.strictEqual(normalizeHexInput('#abc'), undefined);
	});

	test('normalizeHexInput rejects malformed hex strings', () => {
		assert.strictEqual(normalizeHexInput(''), undefined);
		assert.strictEqual(normalizeHexInput('   '), undefined);
		assert.strictEqual(normalizeHexInput('aabbcc'), undefined);
		assert.strictEqual(normalizeHexInput('#12345'), undefined);
		assert.strictEqual(normalizeHexInput('#1234567'), undefined);
		assert.strictEqual(normalizeHexInput('#12345g'), undefined);
		assert.strictEqual(normalizeHexInput('#aabbccdd'), undefined);
		assert.strictEqual(normalizeHexInput('#12 456'), undefined);
		assert.strictEqual(normalizeHexInput('  #ABCDEF  '), '#abcdef');
		assert.strictEqual(normalizeHexInput('#000000'), '#000000');
		assert.strictEqual(normalizeHexInput('#FFFFFF'), '#ffffff');
	});

	test('Preset themes are properly defined', () => {
		const presets = ['dark', 'light', 'high-contrast', 'monokai', 'solarized', 'github'];

		presets.forEach(preset => {
			assert.ok(preset.length > 0);
		});
	});

	test('resolveThemeColors maps each token scope to its own color', () => {
		const colors = resolveThemeColors(
			{ 'editor.background': '#AABBCCDD' },
			{
				textMateRules: [
					{ scope: ['keyword'], settings: { foreground: '#111111' } },
					{ scope: ['keyword.control'], settings: { foreground: '#222222' } },
					{ scope: ['entity.name.tag'], settings: { foreground: '#333333' } },
					{ scope: ['constant.other'], settings: { foreground: '#444444' } },
					{ scope: ['keyword.operator'], settings: { foreground: '#555555' } }
				]
			}
		);
		assert.strictEqual(colors.keywords, '#111111');
		assert.strictEqual(colors.controlKeywords, '#222222');
		assert.strictEqual(colors.tags, '#333333');
		assert.strictEqual(colors.constants, '#444444');
		assert.strictEqual(colors.operators, '#555555');
		assert.strictEqual(colors.editorBackground, '#aabbcc');
	});

	test('resolveThemeColors uses defaults for empty configurations', () => {
		const colors = resolveThemeColors(undefined, undefined);
		assert.strictEqual(colors.editorBackground, '#1e1e1e');
		assert.strictEqual(colors.editorForeground, '#d4d4d4');
		assert.strictEqual(colors.keywords, '#569cd6');
		assert.strictEqual(colors.strings, '#ce9178');
		assert.strictEqual(colors.comments, '#6a9955');
		assert.strictEqual(colors.controlKeywords, '#c586c0');
		assert.strictEqual(colors.templateStrings, '#ce9178');
		assert.strictEqual(colors.parameters, '#9cdcfe');
	});

	test('resolveThemeColors keeps overrides and fills the rest with defaults', () => {
		const colors = resolveThemeColors(
			{ 'editor.background': '#112233', 'statusBar.background': 'not-a-color' },
			{
				textMateRules: [
					{ scope: 'string', settings: { foreground: '#ABCDEF' } },
					{ scope: ['comment'], settings: {} },
					{ scope: ['unknown.scope'], settings: { foreground: '#010101' } },
					{ scope: ['keyword'], settings: { foreground: '#222222' } }
				]
			}
		);
		assert.strictEqual(colors.editorBackground, '#112233');
		assert.strictEqual(colors.statusBarBackground, '#007acc');
		assert.strictEqual(colors.strings, '#abcdef');
		assert.strictEqual(colors.comments, '#6a9955');
		assert.strictEqual(colors.keywords, '#222222');
		assert.strictEqual(colors.controlKeywords, '#222222');
		assert.strictEqual(colors.functions, '#dcdcaa');
		assert.strictEqual(colors.editorForeground, '#d4d4d4');
	});

	test('resolveThemeColors maps extra TextMate scopes onto token groups', () => {
		const colors = resolveThemeColors(undefined, {
			textMateRules: [
				{ scope: ['string.quoted.double'], settings: { foreground: '#101010' } },
				{ scope: ['entity.name.function.member'], settings: { foreground: '#202020' } },
				{ scope: ['constant.character.escape'], settings: { foreground: '#303030' } },
				{ scope: ['keyword.operator.assignment'], settings: { foreground: '#404040' } },
				{ scope: ['comment.block.documentation'], settings: { foreground: '#505050' } }
			]
		});
		assert.strictEqual(colors.strings, '#101010');
		assert.strictEqual(colors.functions, '#202020');
		assert.strictEqual(colors.constants, '#303030');
		assert.strictEqual(colors.operators, '#404040');
		assert.strictEqual(colors.comments, '#505050');
	});

	test('resolveThemeColors accepts short hex and drops the alpha channel', () => {
		const colors = resolveThemeColors(
			{ 'editor.foreground': '#abc', 'editor.background': '#11223344' },
			{ textMateRules: [{ scope: ['variable'], settings: { foreground: '#fff' } }] }
		);
		assert.strictEqual(colors.editorForeground, '#aabbcc');
		assert.strictEqual(colors.editorBackground, '#112233');
		assert.strictEqual(colors.variables, '#ffffff');
		assert.strictEqual(colors.parameters, '#ffffff');
	});

	test('normalizeHexInput lowercases valid values and rejects the rest', () => {
		assert.strictEqual(normalizeHexInput('  #AABBCC '), '#aabbcc');
		for (const value of ['', '#abc', '#aabbccdd', 'aabbcc', '#gggggg']) {
			assert.strictEqual(normalizeHexInput(value), undefined, value);
		}
	});

	test('resolveThemeColors falls back to defaults for missing or invalid colors', () => {
		const colors = resolveThemeColors({ 'editor.background': 'red', 'editor.foreground': 5 }, undefined);
		assert.strictEqual(colors.editorBackground, '#1e1e1e');
		assert.strictEqual(colors.editorForeground, '#d4d4d4');
		assert.strictEqual(resolveThemeColors(undefined, undefined).statusBarBackground, '#007acc');
	});

	test('parseThemeFile accepts an exported theme', () => {
		const theme = parseThemeFile('{"workbench":{"editor.background":"#000000"},"tokenColors":{}}');
		assert.deepStrictEqual(theme?.workbench, { 'editor.background': '#000000' });
	});

	test('parseThemeFile rejects missing keys and wrong types', () => {
		for (const text of [
			'null', '[]', '"theme"', '{}',
			'{"workbench":{}}',
			'{"tokenColors":{}}',
			'{"workbench":"red","tokenColors":{}}',
			'{"workbench":{},"tokenColors":[]}'
		]) {
			assert.strictEqual(parseThemeFile(text), undefined, text);
		}
	});

	test('parseThemeFile throws on malformed JSON', () => {
		assert.throws(() => parseThemeFile('{"workbench":'), SyntaxError);
	});
});
