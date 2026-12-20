import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Language = 'zh' | 'en' | 'ja' | 'ko'

export interface Translation {
  // Header
  title: string
  subtitle: string

  // Sections
  plainText: string
  base64Encoded: string

  // Placeholders
  textPlaceholder: string
  base64Placeholder: string

  // Controls & Commands
  liveConvert: string
  urlSafe: string
  urlSafeTooltip: string
  noPadding: string
  noPaddingTooltip: string
  encode: string
  decode: string
  paste: string
  pasteTooltip: string
  copy: string
  copied: string
  clear: string
  clearAll: string
  uploadFile: string
  uploadFileTooltip: string
  downloadFile: string
  downloadFileTooltip: string
  languageSelector: string
  themeLight: string
  themeDark: string
  dropFileHint: string
  binaryBanner: (size: string, mime: string | null) => string
  binaryFileLoaded: (fileName: string, size: string) => string

  // Status line
  statusReady: string
  statusEncodeFailed: string
  statusInvalidChars: string
  statusInvalidLength: string
  statusInvalidPadding: string
  statusDecodeFailed: string
  statusEncoded: (textChars: number, b64Chars: number, ms: string) => string
  statusDecoded: (b64Chars: number, textChars: number, ms: string) => string
  statusFileEncoded: (fileName: string, bytes: string, b64Chars: number, ms: string) => string
  statusBinaryDecoded: (size: string, mime: string | null, ms: string) => string

  // Toast messages
  emptyInput: string
  emptyInputDesc: string
  encodeFailed: string
  encodeFailedDesc: string
  decodeFailed: string
  decodeFailedDesc: string
  noContentToCopy: string
  noContentToCopyDesc: string
  copyFailed: string
  copyFailedDesc: string
  pasteFailed: string
  pasteFailedDesc: string
  fileTooLarge: string
  fileTooLargeDesc: (maxMb: number) => string
  fileReadFailed: string
  fileReadFailedDesc: string
  downloaded: string
  downloadedDesc: (fileName: string) => string
  cleared: string
  clearedDesc: string

  // Footer
  shortcutsHint: string
  footerText: string
}

const translations: Record<Language, Translation> = {
  zh: {
    title: 'Base64 转换工具',
    subtitle: '100% 本地执行的 Base64 编解码工具 · 零外部请求 · 数据永不离开浏览器',

    plainText: '普通文本',
    base64Encoded: 'Base64 编码',

    textPlaceholder: '在此输入文本，或拖入任意文件直接编码为 Base64...',
    base64Placeholder: '在此输入 Base64 字符串（支持 URL-Safe、无填充与 Data URL）...',

    liveConvert: 'live',
    urlSafe: 'url-safe',
    urlSafeTooltip: 'RFC 4648 URL 安全字符集（使用 - 和 _ 替代 + 和 /）',
    noPadding: 'no-pad',
    noPaddingTooltip: '省略末尾的 = 填充字符（常用于 JWT）',
    encode: 'encode',
    decode: 'decode',
    paste: 'paste',
    pasteTooltip: '从剪贴板粘贴',
    copy: 'copy',
    copied: 'copied',
    clear: 'clear',
    clearAll: 'clear-all',
    uploadFile: 'file',
    uploadFileTooltip: '选择文件编码为 Base64（支持拖拽，最大 10MB）',
    downloadFile: 'download',
    downloadFileTooltip: '下载解码后的文件',
    languageSelector: '选择语言',
    themeLight: '切换为浅色模式',
    themeDark: '切换为深色模式',
    dropFileHint: '释放文件以编码为 Base64',
    binaryBanner: (size, mime) =>
      `检测到二进制 Base64 数据（${size}${mime ? ` · ${mime}` : ''}），非 UTF-8 文本，可点击下方 download 直接保存文件。`,
    binaryFileLoaded: (fileName, size) =>
      `已加载二进制文件 ${fileName}（${size}）并编码至右侧。切换 url-safe / no-pad 会实时重新编码。`,

    statusReady: '就绪 · 等待输入或拖入文件',
    statusEncodeFailed: '编码失败 · 无法处理当前输入',
    statusInvalidChars: '无效的 Base64 · 包含非法字符',
    statusInvalidLength: '无效的 Base64 · 长度不合法（余数为 1）',
    statusInvalidPadding: '无效的 Base64 · 填充符 = 位置或数量错误',
    statusDecodeFailed: '无效的 Base64 · 已跳过解码',
    statusEncoded: (textChars, b64Chars, ms) =>
      `编码完成 · ${textChars} 字符 → ${b64Chars} 字符 · ${ms}ms`,
    statusDecoded: (b64Chars, textChars, ms) =>
      `解码完成 · ${b64Chars} 字符 → ${textChars} 字符 · ${ms}ms`,
    statusFileEncoded: (fileName, bytes, b64Chars, ms) =>
      `文件编码完成 · ${fileName}（${bytes}）→ ${b64Chars} 字符 · ${ms}ms`,
    statusBinaryDecoded: (size, mime, ms) =>
      `二进制数据 · ${size}${mime ? ` · ${mime}` : ''} · ${ms}ms · 可直接下载`,

    emptyInput: '输入为空',
    emptyInputDesc: '请输入要转换的内容',
    encodeFailed: '编码失败',
    encodeFailedDesc: '无法将当前内容编码为 Base64',
    decodeFailed: '解码失败',
    decodeFailedDesc: '无效的 Base64 格式，请检查输入内容',
    noContentToCopy: '无内容可复制',
    noContentToCopyDesc: '当前区域为空',
    copyFailed: '复制失败',
    copyFailedDesc: '无法写入剪贴板，请检查浏览器权限',
    pasteFailed: '粘贴失败',
    pasteFailedDesc: '无法读取剪贴板，请检查浏览器权限或使用快捷键粘贴',
    fileTooLarge: '文件过大',
    fileTooLargeDesc: (maxMb) => `单个文件最大支持 ${maxMb} MB，避免浏览器内存卡顿`,
    fileReadFailed: '读取文件失败',
    fileReadFailedDesc: '无法读取所选文件，请重试',
    downloaded: '已开始下载',
    downloadedDesc: (fileName) => `文件已保存为 ${fileName}`,
    cleared: '已清空',
    clearedDesc: '所有输入与文件状态已重置',

    shortcutsHint: '⌘/Ctrl+Enter 转换 · ⌘/Ctrl+Shift+K 清空',
    footerText: '所有处理均在本地进行 · 无任何网络上报 · 保护您的数据隐私',
  },

  en: {
    title: 'Base64 Converter',
    subtitle: '100% local Base64 encode/decode tool · zero external requests · your data never leaves the browser',

    plainText: 'Plain Text',
    base64Encoded: 'Base64 Encoded',

    textPlaceholder: 'Type text to encode, or drop any file here...',
    base64Placeholder: 'Type a Base64 string (supports URL-safe, unpadded, and Data URLs)...',

    liveConvert: 'live',
    urlSafe: 'url-safe',
    urlSafeTooltip: 'RFC 4648 URL-safe alphabet (- and _ instead of + and /)',
    noPadding: 'no-pad',
    noPaddingTooltip: 'Omit trailing = padding characters (common for JWT)',
    encode: 'encode',
    decode: 'decode',
    paste: 'paste',
    pasteTooltip: 'Paste from clipboard',
    copy: 'copy',
    copied: 'copied',
    clear: 'clear',
    clearAll: 'clear-all',
    uploadFile: 'file',
    uploadFileTooltip: 'Choose a file to encode to Base64 (drag & drop supported, max 10MB)',
    downloadFile: 'download',
    downloadFileTooltip: 'Download decoded binary file',
    languageSelector: 'Select language',
    themeLight: 'Switch to light theme',
    themeDark: 'Switch to dark theme',
    dropFileHint: 'Drop file to encode as Base64',
    binaryBanner: (size, mime) =>
      `Binary Base64 payload detected (${size}${mime ? ` · ${mime}` : ''}) — not valid UTF-8 text. Click download below to save it.`,
    binaryFileLoaded: (fileName, size) =>
      `Loaded binary file ${fileName} (${size}) and encoded to Base64. Toggling url-safe / no-pad updates output live.`,

    statusReady: 'ready · waiting for input or file drop',
    statusEncodeFailed: 'encode failed · unable to encode input',
    statusInvalidChars: 'invalid base64 · unexpected characters',
    statusInvalidLength: 'invalid base64 · invalid length (mod 4 === 1)',
    statusInvalidPadding: 'invalid base64 · malformed = padding',
    statusDecodeFailed: 'invalid base64 · decode skipped',
    statusEncoded: (textChars, b64Chars, ms) =>
      `encoded · ${textChars} chars → ${b64Chars} chars · ${ms}ms`,
    statusDecoded: (b64Chars, textChars, ms) =>
      `decoded · ${b64Chars} chars → ${textChars} chars · ${ms}ms`,
    statusFileEncoded: (fileName, bytes, b64Chars, ms) =>
      `file encoded · ${fileName} (${bytes}) → ${b64Chars} chars · ${ms}ms`,
    statusBinaryDecoded: (size, mime, ms) =>
      `binary payload · ${size}${mime ? ` · ${mime}` : ''} · ${ms}ms · ready to download`,

    emptyInput: 'Empty Input',
    emptyInputDesc: 'Please enter content to convert',
    encodeFailed: 'Encode Failed',
    encodeFailedDesc: 'Unable to encode this input to Base64',
    decodeFailed: 'Decode Failed',
    decodeFailedDesc: 'Invalid Base64 format, please check your input',
    noContentToCopy: 'Nothing to Copy',
    noContentToCopyDesc: 'The text area is empty',
    copyFailed: 'Copy Failed',
    copyFailedDesc: 'Unable to write to clipboard, check browser permissions',
    pasteFailed: 'Paste Failed',
    pasteFailedDesc: 'Unable to read clipboard, check permissions or use keyboard paste',
    fileTooLarge: 'File Too Large',
    fileTooLargeDesc: (maxMb) => `Maximum supported file size is ${maxMb} MB to keep the browser responsive`,
    fileReadFailed: 'File Read Failed',
    fileReadFailedDesc: 'Could not read the selected file, please try again',
    downloaded: 'Download Started',
    downloadedDesc: (fileName) => `Saved decoded payload as ${fileName}`,
    cleared: 'Cleared',
    clearedDesc: 'All inputs and file state have been reset',

    shortcutsHint: '⌘/Ctrl+Enter convert · ⌘/Ctrl+Shift+K clear',
    footerText: 'All processing runs locally · zero network calls · your privacy is protected',
  },

  ja: {
    title: 'Base64 変換ツール',
    subtitle: '完全ローカル実行の Base64 エンコード/デコードツール · 外部通信なし',

    plainText: 'プレーンテキスト',
    base64Encoded: 'Base64 エンコード',

    textPlaceholder: 'テキストを入力するか、ファイルをここにドロップしてエンコード...',
    base64Placeholder: 'Base64 文字列を入力（URL-Safe・パディング省略・Data URL 対応）...',

    liveConvert: 'live',
    urlSafe: 'url-safe',
    urlSafeTooltip: 'RFC 4648 URL セーフ文字セット（+ / の代わりに - _ を使用）',
    noPadding: 'no-pad',
    noPaddingTooltip: '末尾の = パディングを省略（JWT などで使用）',
    encode: 'encode',
    decode: 'decode',
    paste: 'paste',
    pasteTooltip: 'クリップボードから貼り付け',
    copy: 'copy',
    copied: 'copied',
    clear: 'clear',
    clearAll: 'clear-all',
    uploadFile: 'file',
    uploadFileTooltip: 'ファイルを選択して Base64 へエンコード（最大 10MB）',
    downloadFile: 'download',
    downloadFileTooltip: 'デコードしたバイナリをダウンロード',
    languageSelector: '言語を選択',
    themeLight: 'ライトモードへ切替',
    themeDark: 'ダークモードへ切替',
    dropFileHint: 'ファイルをドロップして Base64 にエンコード',
    binaryBanner: (size, mime) =>
      `バイナリ Base64 データを検出しました（${size}${mime ? ` · ${mime}` : ''}）。下の download から保存できます。`,
    binaryFileLoaded: (fileName, size) =>
      `バイナリファイル ${fileName}（${size}）を読み込みエンコードしました。url-safe / no-pad 切替で即座に再計算されます。`,

    statusReady: '待機中 · 入力またはファイルドロップ待ち',
    statusEncodeFailed: 'エンコード失敗 · 入力を処理できません',
    statusInvalidChars: '無効な Base64 · 不正な文字が含まれています',
    statusInvalidLength: '無効な Base64 · 長さが不正です',
    statusInvalidPadding: '無効な Base64 · パディング = が不正です',
    statusDecodeFailed: '無効な Base64 · デコードをスキップしました',
    statusEncoded: (textChars, b64Chars, ms) =>
      `エンコード完了 · ${textChars} 文字 → ${b64Chars} 文字 · ${ms}ms`,
    statusDecoded: (b64Chars, textChars, ms) =>
      `デコード完了 · ${b64Chars} 文字 → ${textChars} 文字 · ${ms}ms`,
    statusFileEncoded: (fileName, bytes, b64Chars, ms) =>
      `ファイル変換完了 · ${fileName}（${bytes}）→ ${b64Chars} 文字 · ${ms}ms`,
    statusBinaryDecoded: (size, mime, ms) =>
      `バイナリ検出 · ${size}${mime ? ` · ${mime}` : ''} · ${ms}ms · ダウンロード可能`,

    emptyInput: '入力が空です',
    emptyInputDesc: '変換する内容を入力してください',
    encodeFailed: 'エンコード失敗',
    encodeFailedDesc: 'この内容を Base64 にエンコードできません',
    decodeFailed: 'デコード失敗',
    decodeFailedDesc: '無効な Base64 形式です。入力内容を確認してください',
    noContentToCopy: 'コピーする内容がありません',
    noContentToCopyDesc: 'テキストエリアが空です',
    copyFailed: 'コピー失敗',
    copyFailedDesc: 'クリップボードに書き込めません。権限を確認してください',
    pasteFailed: '貼り付け失敗',
    pasteFailedDesc: 'クリップボードを読み取れません。権限を確認するかショートカットで貼り付けてください',
    fileTooLarge: 'ファイルが大きすぎます',
    fileTooLargeDesc: (maxMb) => `ブラウザの安定動作のため最大 ${maxMb} MB まで対応しています`,
    fileReadFailed: 'ファイル読み込み失敗',
    fileReadFailedDesc: '選択したファイルを読み込めませんでした',
    downloaded: 'ダウンロード開始',
    downloadedDesc: (fileName) => `${fileName} として保存しました`,
    cleared: 'クリア完了',
    clearedDesc: 'すべての入力内容をリセットしました',

    shortcutsHint: '⌘/Ctrl+Enter 変換 · ⌘/Ctrl+Shift+K クリア',
    footerText: 'すべての処理はローカルで実行 · 外部送信なし · プライバシーを保護',
  },

  ko: {
    title: 'Base64 변환기',
    subtitle: '100% 로컬 실행 Base64 인코딩/디코딩 도구 · 외부 요청 없음 · 데이터가 브라우저를 떠나지 않습니다',

    plainText: '일반 텍스트',
    base64Encoded: 'Base64 인코딩',

    textPlaceholder: '인코딩할 텍스트를 입력하거나 파일을 여기로 드래그하세요...',
    base64Placeholder: '디코딩할 Base64 문자열을 입력하세요 (URL-Safe, 패딩 생략, Data URL 지원)...',

    liveConvert: 'live',
    urlSafe: 'url-safe',
    urlSafeTooltip: 'RFC 4648 URL 안전 문자셋 (+ / 대신 - _ 사용)',
    noPadding: 'no-pad',
    noPaddingTooltip: '끝부분 = 패딩 문자 생략 (JWT 등에 사용)',
    encode: 'encode',
    decode: 'decode',
    paste: 'paste',
    pasteTooltip: '클립보드에서 붙여넣기',
    copy: 'copy',
    copied: 'copied',
    clear: 'clear',
    clearAll: 'clear-all',
    uploadFile: 'file',
    uploadFileTooltip: '파일을 선택해 Base64로 인코딩 (드래그 지원, 최대 10MB)',
    downloadFile: 'download',
    downloadFileTooltip: '디코딩된 바이너리 파일 다운로드',
    languageSelector: '언어 선택',
    themeLight: '라이트 모드로 전환',
    themeDark: '다크 모드로 전환',
    dropFileHint: '파일을 놓아 Base64로 인코딩',
    binaryBanner: (size, mime) =>
      `바이너리 Base64 데이터가 감지되었습니다 (${size}${mime ? ` · ${mime}` : ''}). 아래 download 버튼으로 저장하세요.`,
    binaryFileLoaded: (fileName, size) =>
      `바이너리 파일 ${fileName} (${size})을 불러와 인코딩했습니다. url-safe / no-pad 변경 시 즉시 갱신됩니다.`,

    statusReady: '대기 중 · 입력 또는 파일 드롭 대기',
    statusEncodeFailed: '인코딩 실패 · 입력을 처리할 수 없습니다',
    statusInvalidChars: '잘못된 Base64 · 허용되지 않은 문자 포함',
    statusInvalidLength: '잘못된 Base64 · 길이가 올바르지 않음',
    statusInvalidPadding: '잘못된 Base64 · 패딩(=) 위치 또는 개수 오류',
    statusDecodeFailed: '잘못된 Base64 · 디코딩 건너뜀',
    statusEncoded: (textChars, b64Chars, ms) =>
      `인코딩 완료 · ${textChars}자 → ${b64Chars}자 · ${ms}ms`,
    statusDecoded: (b64Chars, textChars, ms) =>
      `디코딩 완료 · ${b64Chars}자 → ${textChars}자 · ${ms}ms`,
    statusFileEncoded: (fileName, bytes, b64Chars, ms) =>
      `파일 인코딩 완료 · ${fileName} (${bytes}) → ${b64Chars}자 · ${ms}ms`,
    statusBinaryDecoded: (size, mime, ms) =>
      `바이너리 데이터 · ${size}${mime ? ` · ${mime}` : ''} · ${ms}ms · 다운로드 가능`,

    emptyInput: '입력이 비어 있음',
    emptyInputDesc: '변환할 내용을 입력해주세요',
    encodeFailed: '인코딩 실패',
    encodeFailedDesc: '현재 내용을 Base64로 인코딩할 수 없습니다',
    decodeFailed: '디코딩 실패',
    decodeFailedDesc: '잘못된 Base64 형식입니다. 입력 내용을 확인해주세요',
    noContentToCopy: '복사할 내용 없음',
    noContentToCopyDesc: '텍스트 영역이 비어 있습니다',
    copyFailed: '복사 실패',
    copyFailedDesc: '클립보드에 쓸 수 없습니다. 브라우저 권한을 확인해주세요',
    pasteFailed: '붙여넣기 실패',
    pasteFailedDesc: '클립보드를 읽을 수 없습니다. 권한을 확인하거나 단축키로 붙여넣으세요',
    fileTooLarge: '파일 크기 초과',
    fileTooLargeDesc: (maxMb) => `브라우저 성능을 위해 최대 ${maxMb} MB까지 지원합니다`,
    fileReadFailed: '파일 읽기 실패',
    fileReadFailedDesc: '선택한 파일을 읽을 수 없습니다. 다시 시도해주세요',
    downloaded: '다운로드 시작',
    downloadedDesc: (fileName) => `${fileName} 파일로 저장되었습니다`,
    cleared: '지워짐',
    clearedDesc: '모든 입력과 파일 상태가 초기화되었습니다',

    shortcutsHint: '⌘/Ctrl+Enter 변환 · ⌘/Ctrl+Shift+K 전체 지우기',
    footerText: '모든 처리는 로컬에서 수행 · 외부 전송 없음 · 개인정보 보호',
  },
}

function applyLanguageToDocument(language: Language) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = language
  document.title = `${translations[language].title} · Terminal Base64`
}

interface I18nState {
  currentLanguage: Language
  setLanguage: (language: Language) => void
  t: Translation
}

export const useI18nStore = create<I18nState>()(
  persist(
    (set) => ({
      currentLanguage: 'zh',
      setLanguage: (language: Language) => {
        applyLanguageToDocument(language)
        set({
          currentLanguage: language,
          t: translations[language],
        })
      },
      t: translations.zh,
    }),
    {
      name: 'base64-converter-i18n',
      partialize: (state) => ({ currentLanguage: state.currentLanguage }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          const lang: Language =
            state.currentLanguage in translations ? state.currentLanguage : 'zh'
          state.currentLanguage = lang
          state.t = translations[lang]
          applyLanguageToDocument(lang)
        }
      },
    }
  )
)

export const languages: Record<Language, { name: string; flag: string }> = {
  zh: { name: '中文', flag: '🇨🇳' },
  en: { name: 'English', flag: '🇺🇸' },
  ja: { name: '日本語', flag: '🇯🇵' },
  ko: { name: '한국어', flag: '🇰🇷' },
}
