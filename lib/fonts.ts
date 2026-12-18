import localFont from "next/font/local";

const inter = localFont({
  src: "./font-assets/Inter-Variable.ttf",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

const noto = localFont({
  src: "./font-assets/NotoSansDevanagari-Variable.ttf",
  weight: "100 900",
  style: "normal",
  variable: "--font-noto",
  display: "swap",
});

export { inter, noto };

export const themeInitScript = `
(function () {
  try {
    var t = localStorage.getItem("sharkari-theme");
    var dark = t === "dark" || (t !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (dark) document.documentElement.classList.add("dark");
    var l = localStorage.getItem("sharkari-lang");
    if (l === "hi") document.documentElement.lang = "hi";
  } catch (e) {}
})();
`;
