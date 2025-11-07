/* Gerador de Senhas Seguras - app.js (versão corrigida e mais robusta) */

const OUTPUT = document.getElementById('output');
const COPY_BTN = document.getElementById('copyBtn');
const LENGTH = document.getElementById('length');
const LENGTH_VAL = document.getElementById('lengthValue');
const UPPER = document.getElementById('upper');
const LOWER = document.getElementById('lower');
const NUMBERS = document.getElementById('numbers');
const SYMBOLS = document.getElementById('symbols');
const EXCLUDE = document.getElementById('excludeAmbiguous');
const GENERATE = document.getElementById('generateBtn');
const SAVE = document.getElementById('saveBtn');
const STRENGTH_METER = document.getElementById('strengthMeter');
const STRENGTH_TEXT = document.getElementById('strengthText');

/* Se algum elemento não existir, evita lançar erro e encerra */
if (!OUTPUT || !COPY_BTN || !LENGTH || !LENGTH_VAL || !UPPER || !LOWER || !NUMBERS || !SYMBOLS || !EXCLUDE || !GENERATE || !SAVE || !STRENGTH_METER || !STRENGTH_TEXT) {
  console.error('Elementos do DOM ausentes — verifique se os IDs no HTML batem com o script.');
  // não tenta executar mais
} else {

  const CHARS = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.<>?/~`'
  };

  // caracteres considerados ambíguos (aspas internas já escapadas)
  const AMBIGUOUS = "Il1O0`;,:'\"";
  const AMBIGUOUS_SET = new Set(AMBIGUOUS.split(''));

  function filterAmbiguousFromString(s) {
    if (!s) return s;
    return Array.from(s).filter(c => !AMBIGUOUS_SET.has(c)).join('');
  }

  function buildCharset(options) {
    let set = '';
    if (options.upper) set += CHARS.upper;
    if (options.lower) set += CHARS.lower;
    if (options.numbers) set += CHARS.numbers;
    if (options.symbols) set += CHARS.symbols;
    if (options.excludeAmbiguous) {
      set = filterAmbiguousFromString(set);
    }
    return set;
  }

  // secure random integer 0..max-1 sem bias
  function secureRandomInt(max) {
    if (max <= 0) throw new Error('secureRandomInt: max must be > 0');
    const UINT32_MAX = 0xFFFFFFFF;
    const array = new Uint32Array(1);
    // evitar bias: rejeitar valores >= floor((2^32)/max)*max
    const rangeLimit = Math.floor((UINT32_MAX + 1) / max) * max;
    let val;
    do {
      window.crypto.getRandomValues(array);
      val = array[0];
    } while (val >= rangeLimit);
    return val % max;
  }

  function generatePassword(len, options) {
    const charset = buildCharset(options);
    if (!charset || charset.length === 0) return '';

    // montar conjuntos obrigatórios (já aplicando exclusão de ambíguos, se solicitado)
    const requiredSets = [];
    if (options.upper) requiredSets.push(options.excludeAmbiguous ? filterAmbiguousFromString(CHARS.upper) : CHARS.upper);
    if (options.lower) requiredSets.push(options.excludeAmbiguous ? filterAmbiguousFromString(CHARS.lower) : CHARS.lower);
    if (options.numbers) requiredSets.push(options.excludeAmbiguous ? filterAmbiguousFromString(CHARS.numbers) : CHARS.numbers);
    if (options.symbols) requiredSets.push(options.excludeAmbiguous ? filterAmbiguousFromString(CHARS.symbols) : CHARS.symbols);

    let passwordChars = [];

    // inserir pelo menos 1 de cada conjunto selecionado (se couber no tamanho)
    for (let set of requiredSets) {
      if (!set || set.length === 0) continue;
      const idx = secureRandomInt(set.length);
      passwordChars.push(set[idx]);
    }

    // preencher o restante com a charset final
    for (let i = passwordChars.length; i < len; i++) {
      const idx = secureRandomInt(charset.length);
      passwordChars.push(charset[idx]);
    }

    // embaralhar (Fisher-Yates usando secureRandomInt)
    for (let i = passwordChars.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [passwordChars[i], passwordChars[j]] = [passwordChars[j], passwordChars[i]];
    }

    return passwordChars.join('');
  }

  function evaluateStrength(pwd) {
    let score = 0;
    if (!pwd) return 0;
    // comprimento
    if (pwd.length >= 12) score += 2;
    else if (pwd.length >= 8) score += 1;

    // diversidade de classes
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasNum = /[0-9]/.test(pwd);
    const hasSym = /[^A-Za-z0-9]/.test(pwd);
    const classes = [hasUpper, hasLower, hasNum, hasSym].filter(Boolean).length;
    score += Math.max(0, classes - 1); // 0..3

    // penalizar repetições longas
    if (/(.)\1{3,}/.test(pwd)) score = Math.max(0, score - 1);

    // normalizar entre 0..4
    score = Math.min(4, score);
    return score;
  }

  // UI handlers
  function updateLengthLabel() {
    LENGTH_VAL.textContent = LENGTH.value;
  }

  function updateStrength(pwd) {
    const s = evaluateStrength(pwd);
    STRENGTH_METER.value = s;
    const texts = ['Muito fraca', 'Fraca', 'Média', 'Forte', 'Muito forte'];
    STRENGTH_TEXT.textContent = texts[s] || '—';
  }

  function handleGenerate() {
    const len = parseInt(LENGTH.value, 10) || 0;
    const options = {
      upper: UPPER.checked,
      lower: LOWER.checked,
      numbers: NUMBERS.checked,
      symbols: SYMBOLS.checked,
      excludeAmbiguous: EXCLUDE.checked
    };

    if (!options.upper && !options.lower && !options.numbers && !options.symbols) {
      alert('Selecione pelo menos um tipo de caractere.');
      return;
    }

    // se o tamanho for muito pequeno, avisar (mas permitir)
    const selectedTypes = [options.upper, options.lower, options.numbers, options.symbols].filter(Boolean).length;
    if (len < selectedTypes) {
      if (!confirm('Tamanho muito pequeno para garantir um caractere de cada tipo selecionado. Continuar?')) return;
    }

    const pwd = generatePassword(len, options);
    OUTPUT.value = pwd;
    updateStrength(pwd);
  }

  function handleCopy() {
    if (!OUTPUT.value) return;
    navigator.clipboard.writeText(OUTPUT.value).then(() => {
      COPY_BTN.textContent = 'Copiado!';
      setTimeout(() => (COPY_BTN.textContent = 'Copiar'), 1500);
    }).catch(() => {
      alert('Não foi possível copiar automaticamente. Selecione e copie manualmente.');
    });
  }

  function handleSave() {
    if (!OUTPUT.value) return alert('Gere uma senha primeiro.');
    const blob = new Blob([OUTPUT.value + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `senha-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // eventos
  LENGTH.addEventListener('input', () => { updateLengthLabel(); updateStrength(OUTPUT.value); });
  GENERATE.addEventListener('click', handleGenerate);
  COPY_BTN.addEventListener('click', handleCopy);
  SAVE.addEventListener('click', handleSave);

  // inicialização
  updateLengthLabel();
  updateStrength('');

  // gerar uma senha inicial após o load
  window.addEventListener('load', () => { setTimeout(() => GENERATE.click(), 50); });
}

const LANG_BTN = document.getElementById("langToggle");
let currentLang = localStorage.getItem("lang") || "pt";

const TEXTS = {
  pt: {
    title: "Gerador de Senhas Seguras",
    generated: "Senha gerada",
    copy: "Copiar",
    copied: "Copiado!",
    size: "Tamanho",
    uppercase: "Maiúsculas (A-Z)",
    lowercase: "Minúsculas (a-z)",
    numbers: "Números (0-9)",
    symbols: "Símbolos (!@#$...)",
    excludeAmbiguous: "Excluir caracteres ambíguos (l, 1, O, 0)",
    generate: "Gerar Senha",
    save: "Baixar .txt",
    strength: "Força:",
    strengths: ["Muito fraca", "Fraca", "Média", "Forte", "Muito forte"],
    infoTitle: "Informações",
    infoText:
      "Gera senhas fortes aleatórias. Combine maiúsculas, minúsculas, números e símbolos para maior segurança.",
    footer: "Feito por João Praia • Projeto: Gerador de Senhas Seguras",
    flag: "🇧🇷 / 🇺🇸",
  },
  en: {
    title: "Secure Password Generator",
    generated: "Generated password",
    copy: "Copy",
    copied: "Copied!",
    size: "Length",
    uppercase: "Uppercase (A-Z)",
    lowercase: "Lowercase (a-z)",
    numbers: "Numbers (0-9)",
    symbols: "Symbols (!@#$...)",
    excludeAmbiguous: "Exclude ambiguous characters (l, 1, O, 0)",
    generate: "Generate Password",
    save: "Download .txt",
    strength: "Strength:",
    strengths: ["Very weak", "Weak", "Medium", "Strong", "Very strong"],
    infoTitle: "Information",
    infoText:
      "Generates strong random passwords. Combine uppercase, lowercase, numbers and symbols for better security.",
    footer: "Made by you • Project: Secure Password Generator",
    flag: "🇺🇸 / 🇧🇷",
  },
};

function applyLanguage(lang) {
  const t = TEXTS[lang];
  if (!t) return;

  // Título e labels principais
  document.title = t.title;
  document.querySelector("h1").textContent = t.title;
  document.querySelector('label[for="output"]').textContent = t.generated;
  COPY_BTN.textContent = t.copy;
  GENERATE.textContent = t.generate;
  SAVE.textContent = t.save;
  document.querySelector(".strength label").textContent = t.strength;
  document.querySelector(".info summary").textContent = t.infoTitle;
  document.querySelector(".info p").textContent = t.infoText;
  document.querySelector("footer small").textContent = t.footer;

  // Labels das opções
  document.querySelector('label[for="upper"]').lastChild.textContent =
    " " + t.uppercase;
  document.querySelector('label[for="lower"]').lastChild.textContent =
    " " + t.lowercase;
  document.querySelector('label[for="numbers"]').lastChild.textContent =
    " " + t.numbers;
  document.querySelector('label[for="symbols"]').lastChild.textContent =
    " " + t.symbols;
  document.querySelector('label[for="excludeAmbiguous"]').lastChild.textContent =
    " " + t.excludeAmbiguous;
  document.querySelector('label[for="length"]').firstChild.textContent =
    `${t.size}: `;

  // Atualiza força da senha, se existir
  const pwd = OUTPUT.value;
  const score = evaluateStrength(pwd);
  STRENGTH_METER.value = score;
  STRENGTH_TEXT.textContent = t.strengths[score] || "—";

  // Atualiza botão de idioma com bandeiras
  LANG_BTN.textContent = t.flag;
  LANG_BTN.classList.remove("active-br", "active-en");
  LANG_BTN.classList.add(lang === "pt" ? "active-br" : "active-en");
}

function toggleLanguage() {
  currentLang = currentLang === "pt" ? "en" : "pt";
  localStorage.setItem("lang", currentLang);
  applyLanguage(currentLang);
}

if (LANG_BTN) {
  LANG_BTN.addEventListener("click", toggleLanguage);
  applyLanguage(currentLang);
}