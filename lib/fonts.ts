import localFont from "next/font/local";

const inter = localFont({
  src: "./font-assets/Inter-Variable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

const noto = localFont({
  src: "./font-assets/NotoSansDevanagari-Variable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-noto",
  preload: false,
  display: "swap",
});

export { inter, noto };

export const themeInitScript = `
(function () {
  var theme = null;
  var lang = null;
  try {
    theme = localStorage.getItem("sharkari-theme");
    lang = localStorage.getItem("sharkari-lang");
  } catch (e) {}
  var dark = theme === "dark" || (theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  document.documentElement.lang = lang === "hi" ? "hi" : "en";
})();
`;
